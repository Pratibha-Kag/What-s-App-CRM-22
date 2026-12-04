---
name: database-migrations
description: >-
  Design and execute forward-only Prisma MySQL schema migrations with multi-tenant
  indexes and financial precision. Use when adding or modifying database tables.
---

# Database Migrations Skill

## Steps
1. **Verify Schema Rules (`docs/DATABASE.md`):**
   - Every tenant-owned table includes `customer_id` (FK → `customers.id`) as the leading column in composite indexes.
   - Financial columns (`wallet_balance`, `reserved_balance`, `amount`, `unit_price`) use `DECIMAL(12,4)` or `DECIMAL(10,4)`.
   - Core tables include `deleted_at`; `wallet_transactions` and `audit_logs` remain immutable (no soft-delete/update).
2. **Author Migration:** Update `prisma/schema.prisma`, then run `npx prisma migrate dev --name <descriptive_name>` in development (or `npx prisma migrate deploy` in staging/prod).
3. **Seed Idempotently:** Keep `prisma/seed.ts` idempotent (`upsert`) for `roles`, `permissions`, `message_pricing`, and initial `SUPER_ADMIN`.
4. **Verify:** Run `npx prisma validate`, inspect generated SQL, and execute integration tests against the migrated MySQL schema.
