# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability in TinyML Edge Inspector, please
**do not** file a public issue.

Instead, email the maintainers directly. We will respond within 48 hours
and work with you on a coordinated disclosure timeline.

## Security Considerations

This project runs entirely in the browser with no server-side component,
which limits the attack surface to:

- **Supply chain**: Dependencies are audited via `npm audit`. We intentionally
  keep the dependency tree small (React + Recharts + Vite toolchain).
- **XSS**: The C code generator outputs static text; no user input is eval'd.
  The app processes numeric sensor data only.
- **Chrome Extension**: The extension uses Manifest V3 with minimal permissions
  (`storage` only). No `host_permissions` are requested.

## Dependency Updates

Run regularly:

```bash
npm audit
npm outdated
```
