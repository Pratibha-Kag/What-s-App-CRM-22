---
name: api-development
description: >-
  Build REST API endpoints and Socket.IO events in whatsappcrm-backend using Express,
  TypeScript, Prisma, and Swagger. Use when implementing backend routes and contracts.
---

# API Development Skill

## Steps
1. **Check Contract:** Review `docs/API.md` and the standard envelope `{ success, data, meta?, error? }` under `/api/v1/*`.
2. **Enforce Auth & Tenancy:** Apply Express middleware `authenticateJwt`, `requireRoles` (`SUPER_ADMIN`, `CUSTOMER_ADMIN`, `AGENT`), and `enforceTenantScope` (`req.user.customerId` forced for non-Super-Admin).
3. **Validate & Paginate:** Validate `body`/`query`/`params` with strict DTO schemas; support server-side `page`, `limit`, `sort`, `search`, and module filters.
4. **Handle Atomic & Async Ops:** Wrap wallet/ledger mutations in `prisma.$transaction` with `FOR UPDATE`; offload bulk sends/webhooks/syncs to BullMQ.
5. **Document & Test:** Update Swagger annotations and write Supertest integration tests covering `200/201`, `400`, `401`, `403`, `404`, and cross-tenant isolation.
