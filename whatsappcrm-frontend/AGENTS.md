---
description: Workspace-wide instructions and verified architectural boundaries for AI agents working on WhatsApp CRM.
---

# AGENTS.md — WhatsApp CRM Workspace Guide

## 1. Repository Layout
- `whatsappcrm-frontend/` — **Verified & Active:** React 18 + Vite 5 + JavaScript + Tailwind CSS + React Router v6 + Zustand + TanStack Query + TanStack Table v8 frontend. Runs in UI-only standalone mode (`localStorage` + mock data).
- `whatsappcrm-backend/` — **Empty (Planned):** Target directory for the approved Node.js + Express.js + TypeScript + MySQL + Prisma ORM + Redis + BullMQ + Socket.IO + JWT + Swagger backend.

## 2. Critical Architectural Facts (Verified)
1. **Active Router vs. Legacy Code:**
   - `whatsappcrm-frontend/src/main.jsx` mounts `src/App.jsx`, which defines the active inline `AppRoutes()` using the **3-role model**: `SUPER_ADMIN`, `ADMIN`/`CUSTOMER_ADMIN`, and `AGENT`/`CUSTOMER_SUPPORT`/`SUPPORT`.
   - `src/routes/AppRoutes.jsx` is **unmounted legacy code**. Do not treat `pages/manager/*`, `pages/team-leader/*`, `pages/counselor/*`, `pages/support/*`, `pages/admin/*`, `pages/service-user/*`, `pages/team-member/*`, or `pages/super-admin/*` as active routes.
2. **UI-Locked Frontend & Strict Preservation:**
   - Strictly **prohibited** without explicit approval: Next.js migration, React Native conversion, rewriting the existing JavaScript frontend in TypeScript, replacing Zustand, replacing React Router / TanStack Query / TanStack Table, creating a duplicate frontend application, or unapproved UI, JSX, CSS, Tailwind, route, or component redesign.
   - Permit **only** approved, necessary API service (`src/services/api.js`), store, hook, or adapter integration changes.
3. **Zero Real Backend Calls Yet:**
   - `src/services/api.js` is a UI-only mock stub. Zero `fetch()`, Axios, or Socket.IO connections exist in `src/`.
4. **Multi-Tenancy (`customerId`):**
   - Frontend uses `resolveScopedCustomerId(role, selectedAccount, explicitCustomerId, user)` in `src/lib/crmUtils.js`.
   - Backend endpoints must **always** derive tenant scope from authenticated JWT (`req.user.customerId`) for `CUSTOMER_ADMIN` and `AGENT`, never trusting client-supplied `customerId`.

## 3. Approval Gates, Verification & Safety Rules
- **Explicit Approval Required:** No Git push, merge, production deployment, destructive database migration, database deletion, or production configuration change without explicit user approval.
- Never claim a build, test, or UI fix passed without running it after the final edit.
- Keep documentation strictly aligned with verified files; label planned backend features explicitly as **Planned**.
- Never use unauthorized scraping or bypass platform terms; use official Meta Cloud API, Meta Graph API, and Google Places / Business Profile APIs only.
