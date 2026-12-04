---
name: code-review
description: >-
  Perform a strict security, multi-tenancy, and code quality review of frontend or
  backend diffs. Use before merging PRs or approving feature/bug-fix implementations.
---

# Code Review Skill

## Checklist
1. **UI Lock & Scope:** Confirm no unrequested changes to locked frontend JSX, CSS, Tailwind, or routes (`App.jsx`).
2. **Tenant Isolation & RBAC:**
   - Frontend uses `resolveScopedCustomerId` correctly.
   - Backend enforces Express middleware `authenticateJwt`, `requireRoles`, and `enforceTenantScope` (never trusts client `customerId` for non-Super-Admin).
3. **Security:** No plaintext secrets/tokens, no SQL concatenation, no unvalidated DTOs, no formula-injection in CSV exports, HMAC verification on webhooks.
4. **Financial & State Safety:** Wallet operations use `prisma.$transaction` + `FOR UPDATE`; React `useMemo`/`useEffect` dependency arrays are complete.
5. **Verification Evidence:** Confirm build (`npm run build`), unit/integration tests, and Playwright checks ran cleanly after the final edit.
