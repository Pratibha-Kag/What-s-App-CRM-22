---
name: project-audit
description: >-
  Perform a read-only architecture, security, RBAC, or QA audit of the WhatsApp CRM
  workspace without modifying source files. Use when auditing routes, stores, APIs, or tenant isolation.
---

# Project Audit Skill

## Steps
1. **Verify Scope & Boundaries:** Confirm `whatsappcrm-frontend/src/App.jsx` is the active router (ignore unmounted `src/routes/AppRoutes.jsx` and legacy folders).
2. **Inspect State & API Layers:** Check `src/store/useStore.js`, `src/store/useWhatsApp*.js`, `src/services/api.js`, and `whatsappcrm-backend/` status.
3. **Check Multi-Tenancy & RBAC:** Verify `RoleRouteGuard.jsx`, `ROLE_ROUTE_ALLOWLIST`, and `resolveScopedCustomerId` usage across pages/stores.
4. **Separate Facts from Plans:** Label verified code behavior, planned features, and open gaps distinctly.
5. **Validate:** Run `npm run build` (and live Playwright checks if UI QA is requested) before reporting.
