---
trigger: glob
globs: whatsappcrm-backend/**
description: Architecture, multi-tenancy, RBAC, and database rules for the planned Express + TypeScript + Prisma backend.
---

# Backend Architecture Rules (`whatsappcrm-backend/`)

1. **Approved Stack:** Node.js (20 LTS), Express.js, TypeScript, MySQL 8.0, Prisma ORM, Redis, BullMQ, Socket.IO, JWT, Swagger/OpenAPI. Build as a clean modular monolith (no microservices).
2. **Mandatory Tenant Isolation:**
   - Every tenant-owned MySQL table must have `customer_id` indexed as the leading key.
   - `enforceTenantScope` middleware must derive `effectiveCustomerId` from `req.user.customerId` for `CUSTOMER_ADMIN` and `AGENT`, ignoring any client-supplied `customerId`. Only `SUPER_ADMIN` may pass an explicit `customerId` filter.
3. **RBAC & Approval Gates:** Enforce `SUPER_ADMIN`, `CUSTOMER_ADMIN`, and `AGENT` permissions on every route via server-side Express middleware (`authenticateJwt`, `requireRoles`); never rely on frontend route guards. No destructive database migration, database deletion, production configuration change, Git push, or deployment without explicit user approval.
4. **Financial Atomicity:** All wallet recharges, holds, deductions, and releases must use `DECIMAL(12,4)` inside `prisma.$transaction` with row-level locking (`SELECT ... FOR UPDATE`). Credit recharges only on verified payment gateway webhooks.
5. **Standard API Envelope:** Return `{ success, data, meta?, error? }` under `/api/v1/*` and document every endpoint in Swagger.
