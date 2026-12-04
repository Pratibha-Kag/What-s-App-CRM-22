---
trigger: glob
globs: whatsappcrm-frontend/src/**
description: Guardrails for preserving the UI-locked React 18 + Vite 5 + JavaScript + Zustand frontend.
---

# Frontend UI & State Guardrails

1. **Strict Preservation Prohibitions:**
   - Do **not** migrate to Next.js or convert to React Native.
   - Do **not** rewrite the existing JavaScript frontend in TypeScript.
   - Do **not** replace Zustand, React Router, TanStack Query, or TanStack Table without explicit approval.
   - Do **not** create a duplicate frontend application.
   - Do **not** perform unapproved UI, JSX, CSS, Tailwind, route, or component redesigns.
2. **Permitted Integration Scope:**
   - Permit only approved, necessary integration changes in `src/services/api.js`, Zustand stores, hooks, or thin data adapters.
3. **Multi-Tenant Scoping:**
   - Always scope tenant-owned reads and writes using `resolveScopedCustomerId(role, selectedAccount, explicitCustomerId, user)` from `src/lib/crmUtils.js`. Never allow non-`SUPER_ADMIN` roles to access another `customerId`.
4. **State & Persistence:**
   - Core CRM, tenants, users, wallet, and integration state live in `src/store/useStore.js`.
   - WhatsApp inbox, templates, campaigns, automations, audiences, and AI sales agent live in `src/store/useWhatsApp*.js`.
   - Keep `src/services/api.js` as the single API/Socket.IO integration boundary when migrating off `localStorage`.
5. **Verification:**
   - Run `npm run build` in `whatsappcrm-frontend/` after any frontend change and verify affected views in a browser at mobile (`375px`) and desktop (`1440px`) widths.
