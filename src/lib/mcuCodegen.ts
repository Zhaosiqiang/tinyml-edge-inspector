/**
 * MCU code generator — produces C-style pseudocode suitable for
 * deployment on Cortex-M0/M4 class microcontrollers.
 *
 * The generated code uses fixed-point arithmetic where sensible
 * and avoids heap allocation (static buffers only).
 */

import type { MCUCodeGenOutput, MCUCodeGenParams, DetectionMethod } from './types';

const METHOD_LABELS: Record<DetectionMethod, string> = {
  moving_average: 'EMA Deviation',
  zscore: 'Z-Score',
  threshold: 'Threshold Classifier',
  tiny_linear: 'Tiny Linear Model',
};

export function generateMcuCode(params: MCUCodeGenParams): MCUCodeGenOutput {
  const { method, windowSize, threshold, samplingRateHz, dataType } = params;

  const windowSizeSamples = windowSize;
  const bytesPerSample = dataType === 'float32' ? 4 : dataType === 'int16' ? 2 : 2;

  // Memory estimates
  const ringBufferBytes = windowSizeSamples * bytesPerSample;
  const stateBytes =
    method === 'zscore' ? 24 :     // mean, m2, count
    method === 'moving_average' ? 8 : // ema, alpha
    method === 'tiny_linear' ? 16 :   // sum_x, sum_y, sum_xy, sum_x2, etc.
    0;
  const estimatedRAM = ringBufferBytes + stateBytes + 32; // +32 for locals/stack
  const estimatedROM = method === 'tiny_linear' ? 1200 : method === 'zscore' ? 800 : 400;

  // Latency estimate (Cortex-M4 @ 48 MHz, rough)
  const opsPerSample =
    method === 'tiny_linear' ? 200 :
    method === 'zscore' ? 80 :
    method === 'moving_average' ? 30 : 10;
  const inferenceLatencyUs = Math.round((opsPerSample * windowSize) / 48);

  const code = generateCode(method, params);
  const headerComment = `/* TinyML Edge Inspector — Auto-generated Inference Code
 * Method:      ${METHOD_LABELS[method]}
 * Window Size: ${windowSize} samples
 * Threshold:   ${threshold}
 * Sample Rate: ${samplingRateHz} Hz
 * Data Type:   ${dataType}
 * Est. RAM:    ${estimatedRAM} bytes
 * Est. ROM:    ${estimatedROM} bytes
 * Est. Latency: ~${inferenceLatencyUs} µs/inference
 * Target:      ARM Cortex-M0/M4 (CMSIS-compatible)
 */`;

  return {
    cCode: headerComment + '\n\n' + code,
    estimatedRAM,
    estimatedROM,
    inferenceLatencyUs,
    windowSizeSamples,
  };
}

function generateCode(method: DetectionMethod, params: MCUCodeGenParams): string {
  const { windowSize, threshold, dataType } = params;
  const dtype = dataType === 'float32' ? 'float' : dataType === 'fixed16' ? 'int16_t' : 'int16_t';
  const W = windowSize;

  switch (method) {
    case 'moving_average':
      return `#include <stdint.h>
#include <math.h>

#define WINDOW_SIZE  ${W}
#define THRESHOLD    ${threshold.toFixed(2)}f

static ${dtype} ring_buffer[WINDOW_SIZE];
static uint8_t buf_idx = 0;
static float ema = 0.0f;
static const float alpha = 2.0f / (WINDOW_SIZE + 1);

/* Called once at startup */
void tinyml_detector_init(void) {
    for (uint8_t i = 0; i < WINDOW_SIZE; i++) {
        ring_buffer[i] = 0;
    }
}

/* Called on each new ADC sample. Returns anomaly score [0.0–1.0]. */
float tinyml_detect_anomaly(${dtype} sample) {
    ring_buffer[buf_idx] = sample;
    buf_idx = (buf_idx + 1) % WINDOW_SIZE;

    /* Update EMA */
    ema = alpha * (float)sample + (1.0f - alpha) * ema;

    /* Compute deviation */
    float deviation = fabsf((float)sample - ema);
    float score = deviation / (THRESHOLD * 3.0f);
    if (score > 1.0f) score = 1.0f;

    /* Risk classification */
    if (score < 0.25f)      { /* LOW risk    — normal operation */ }
    else if (score < 0.50f) { /* MEDIUM risk — monitor */ }
    else if (score < 0.75f) { /* HIGH risk   — alert */ }
    else                    { /* CRITICAL    — immediate action */ }

    return score;
}`;

    case 'zscore':
      return `#include <stdint.h>
#include <math.h>

#define WINDOW_SIZE  ${W}
#define Z_THRESHOLD  ${threshold.toFixed(2)}f

/* Welford's online algorithm state */
static uint32_t n = 0;
static float mean = 0.0f;
static float M2 = 0.0f;

void tinyml_detector_init(void) {
    n = 0;
    mean = 0.0f;
    M2 = 0.0f;
}

float tinyml_detect_anomaly(${dtype} sample) {
    float x = (float)sample;
    n++;

    /* Welford update */
    float delta = x - mean;
    mean += delta / (float)n;
    float delta2 = x - mean;
    M2 += delta * delta2;

    if (n < 5) return 0.0f;

    float variance = M2 / (float)(n - 1);
    float stddev = sqrtf(variance);

    /* Z-score */
    float z = (stddev > 1e-9f) ? fabsf(x - mean) / stddev : 0.0f;
    float score = z / Z_THRESHOLD;
    if (score > 1.0f) score = 1.0f;

    /* Risk classification */
    /* LOW / MEDIUM / HIGH / CRITICAL (same pattern as above) */

    return score;
}`;

    case 'threshold':
      return `#include <stdint.h>

/* 12-bit ADC range: 0–4095 */
#define ADC_CENTER  2047
#define ADC_BAND    ${Math.round(threshold)}

/* Simple threshold classifier — fixed-point friendly, no FPU needed */
int16_t tinyml_detect_anomaly(${dtype} sample) {
    int16_t deviation = (sample > ADC_CENTER)
        ? (sample - ADC_CENTER)
        : (ADC_CENTER - sample);

    if (deviation <= ADC_BAND) {
        return 0;  /* Normal */
    }

    /* Score: how far beyond the band (0–100) */
    int16_t excess = deviation - ADC_BAND;
    int16_t score = (excess * 100) / (4095 - ADC_BAND);
    if (score > 100) score = 100;

    return score;
}`;

    case 'tiny_linear':
      return `#include <stdint.h>
#include <math.h>

#define WINDOW_SIZE  ${W}
#define RESIDUAL_THRESHOLD  ${threshold.toFixed(2)}f

static ${dtype} ring[WINDOW_SIZE];
static uint8_t idx = 0;

/* Simple linear regression: y = w*x + b
 * Uses accumulated sums for online update (O(1) per sample).
 * Fixed-point friendly: sums stored as int32_t. */
static int32_t sum_x  = 0;
static int32_t sum_y  = 0;
static int32_t sum_xy = 0;
static int32_t sum_x2 = 0;
static uint8_t count  = 0;

void tinyml_detector_init(void) {
    idx = 0;
    sum_x = sum_y = sum_xy = sum_x2 = 0;
    count = 0;
    for (uint8_t i = 0; i < WINDOW_SIZE; i++) ring[i] = 0;
}

float tinyml_detect_anomaly(${dtype} sample) {
    int16_t old = ring[idx];
    ring[idx] = sample;
    uint8_t old_idx = idx;
    idx = (idx + 1) % WINDOW_SIZE;

    if (count < WINDOW_SIZE) {
        /* Fill phase: accumulate sums */
        sum_x  += count;
        sum_y  += sample;
        sum_xy += count * sample;
        sum_x2 += count * count;
        count++;
        return 0.0f;
    }

    /* Rolling update: subtract old, add new */
    sum_y  += sample - old;
    sum_xy += (int32_t)(WINDOW_SIZE - 1) * sample
              - (sum_xy - (int32_t)(old_idx) * old) / (WINDOW_SIZE - 1); /* approx */

    /* Fit y = w*x + b */
    float n_f = (float)WINDOW_SIZE;
    float mean_x = (float)sum_x / n_f;
    float mean_y = (float)sum_y / n_f;
    float num = (float)sum_xy - n_f * mean_x * mean_y;
    float den = (float)sum_x2 - n_f * mean_x * mean_x;
    float w = (den > 1e-6f) ? num / den : 0.0f;
    float b = mean_y - w * mean_x;

    /* Predict next value, compare with actual */
    float predicted = w * (float)WINDOW_SIZE + b;
    float residual = fabsf((float)sample - predicted);
    float score = residual / RESIDUAL_THRESHOLD;
    if (score > 1.0f) score = 1.0f;

    return score;
}`;

    default:
      return '/* Unknown method */';
  }
}
