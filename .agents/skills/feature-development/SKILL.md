---
name: feature-development
description: >-
  Plan and implement approved features in WhatsApp CRM aligned with PRD, business rules,
  and multi-tenant architecture. Use when building new backend modules or approved extensions.
---

# Feature Development Skill

## Steps
1. **Check Alignment:** Review `docs/PRD.md`, `docs/BUSINESS_RULES.md`, and `docs/TASKS.md` to confirm the feature is approved and in scope.
2. **Design Data & API First:** Define Prisma model (`customer_id` indexed, `deleted_at` where applicable) and `/api/v1/*` contract with Zod/DTO validation and Swagger docs.
3. **Implement with Middleware:** Enforce `authenticateJwt`, `requireRoles`, and `enforceTenantScope` Express middleware on every endpoint; use BullMQ for async/bulk jobs and Socket.IO for live updates.
4. **Preserve Frontend UI:** Connect via `src/services/api.js` or thin store adapters without altering locked frontend layouts.
5. **Verify:** Run unit/Supertest integration tests (including cross-tenant IDOR checks) and `npm run build`.
