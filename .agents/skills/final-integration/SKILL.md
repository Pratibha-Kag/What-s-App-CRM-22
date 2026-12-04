---
name: final-integration
description: >-
  Connect the UI-locked React frontend to the Express + Prisma + Socket.IO backend
  incrementally via src/services/api.js. Use when migrating modules off localStorage mocks.
---

# Final Integration Skill

## Steps
1. **Prerequisites:** Confirm target backend `/api/v1/*` endpoints pass Swagger + Supertest checks and `docs/KNOWN_ISSUES.md` critical frontend scoping bugs (`LeadSourceHub`, `WhatsAppConnectModal`) are addressed.
2. **Wire `src/services/api.js`:** Replace the mock stub with an Axios instance (`VITE_API_BASE_URL`), JWT `Authorization` header, silent `401` refresh queue, and `socket.io-client`.
3. **Migrate Auth (`useStore.js`):** Update `login()` and `logout()` to call `/api/v1/auth/login` and `/logout` while preserving the `user`, `role`, and `selectedAccount` shapes expected by `RoleRouteGuard`, `Sidebar`, and `Topbar`.
4. **Cut Over Module-by-Module:** Switch one domain at a time (Auth/Users → Leads/Contacts → Wallet → Inbox/Templates → Campaigns/Automations → AI/Integrations) using feature flags (`VITE_USE_API_*`).
5. **Verify:** Run `npm run build` and full 3-role Playwright regression against the live staging backend.
