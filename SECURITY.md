# Security Policy

## Supported Versions

Only the latest stable release on the `public` branch is actively supported with
security updates.

| Version | Supported |
| :--- | :--- |
| `1.x` | Yes |
| `< 1.0.0` (pre-release / legacy) | No |

## Architecture Security Notes

- Memo Male is a **100% client-side offline-first PWA**: there is no central user database or authentication backend.
- Markdown rendering sanitizes URLs (blocking `javascript:`, protocol-relative `//`, and `data:image/svg+xml` vectors) and runs KaTeX with `trust: false`.
- Production HTTP headers enforce `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `Permissions-Policy`.

## Reporting a Vulnerability

If you discover a security vulnerability (for example XSS in Markdown/LaTeX rendering, CSP bypass, or unsafe file import handling), **please do not open a public GitHub issue**.

Instead, report it privately using **GitHub Private Vulnerability Reporting**:

- [Report a vulnerability privately](https://github.com/collabwithglab-rgb/memo_male/security/advisories/new)

Please include:
1. A clear description of the vulnerability and its potential impact.
2. Step-by-step instructions or a minimal proof-of-concept payload to reproduce it.
3. Affected browser/OS and app version.

You can expect an initial acknowledgment within 5 business days and coordinated disclosure once a fix is released.
