# Security Policy

## Supported versions

The latest `main` branch is considered supported for security fixes.

## Reporting a vulnerability

If you discover a security issue, do not open a public issue with exploit details.
Instead, contact the repository owner through the safest available private channel and include:

- A short summary of the issue
- The affected endpoint or file
- Reproduction steps if available
- Any suggested mitigation

## Sensitive data

Do not commit API keys, tokens, or private credentials. Store local secrets in `server/.env` and keep that file out of version control.
