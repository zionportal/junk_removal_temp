# Security Baseline (OWASP-Aligned)

This project now includes a practical security baseline for a lead-generation website.

## What is implemented in this repo

- Security headers for Vercel in `vercel.json`:
  - `Content-Security-Policy`
  - `Strict-Transport-Security`
  - `X-Content-Type-Options`
  - `X-Frame-Options`
  - `Referrer-Policy`
  - `Permissions-Policy`
  - `Cross-Origin-Opener-Policy`
  - `Cross-Origin-Resource-Policy`
- Client-side input hardening in `src/main.ts`:
  - Required field validation and email/phone checks
  - Input sanitization and max-length limits
  - Honeypot bot trap support
  - Minimum human delay and short submit cooldown
- Safer outbound submission behavior:
  - HTTPS-only lead endpoint (except localhost for local testing)
  - Request timeout and stricter fetch settings
- Sensitive form data is no longer persisted in browser storage.

## Still required on your lead endpoint (must-do)

Client-side controls are helpful but not sufficient. Your server endpoint must enforce:

1. Server-side validation for all fields (never trust browser input)
2. Output encoding and safe logging (avoid storing raw untrusted payloads)
3. Rate limiting per IP and per route
4. CORS allowlist to trusted origins only
5. Bot/abuse protections (captcha or provider-level anti-bot)
6. Secure secret handling (no secrets in client code)
7. Monitoring and alerting for abuse spikes and repeated failures

## OWASP references

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
