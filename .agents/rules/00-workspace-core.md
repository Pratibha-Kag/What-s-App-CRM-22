---
trigger: always_on
description: Core workspace architecture, active vs. legacy boundaries, and truthfulness rules for WhatsApp CRM.
---

# Workspace Core Rules — WhatsApp CRM

1. **Repository Structure:**
   - `whatsappcrm-frontend/` is the completed, UI-locked React 18 + Vite frontend running in standalone `localStorage` mode.
   - `whatsappcrm-backend/` is currently empty and reserved for the planned Node.js + Express + TypeScript + MySQL + Prisma + Redis + BullMQ + Socket.IO backend.
2. **Active Router vs. Legacy Code:**
   - Only `whatsappcrm-frontend/src/App.jsx` is mounted. It enforces the 3 active roles: `SUPER_ADMIN`, `ADMIN`/`CUSTOMER_ADMIN`, and `AGENT`/`CUSTOMER_SUPPORT`/`SUPPORT`.
   - `src/routes/AppRoutes.jsx` and the 37 unrouted page files (`pages/admin/*`, `pages/service-user/*`, `pages/team-member/*`, `pages/manager/*`, `pages/team-leader/*`, `pages/counselor/*`, `pages/support/*`, `pages/super-admin/*`) are inactive legacy code. Do not treat them as active.
3. **Strict Truthfulness:**
   - Clearly distinguish **verified implemented behavior** from **planned backend features** and **unverified/open requirements**.
   - Never claim a test, build, or check passed unless you ran it after your final edit and observed it pass.
