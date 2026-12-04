---
trigger: model_decision
description: Security, official API compliance, and verification standards for auth, webhooks, integrations, and QA.
---

# Security, Integration & Testing Rules

1. **Authentication & Tokens:** Hash passwords with Argon2id. Use short-lived JWT access tokens + HttpOnly rotated refresh tokens with reuse detection.
2. **Official APIs Only:** Use official Meta WhatsApp Business Cloud API, Meta Graph API, Google Business Profile OAuth, and official Google Places API. Never implement unauthorized scraping or platform-restriction bypasses.
3. **Webhook & Secret Security:** Verify inbound Meta webhooks with `X-Hub-Signature-256` and gateway webhooks with provider signatures. Encrypt stored third-party tokens/keys with AES-256-GCM.
4. **Input & Upload Safety:** Validate all DTOs (`whitelist: true`), escape CSV formula prefixes (`=`, `+`, `-`, `@`) on export, and validate MIME/size on file uploads.
5. **Testing Gate:** Backend modules require unit tests + Supertest cross-tenant/IDOR integration tests; frontend changes require `npm run build` and zero console/overflow regressions.
