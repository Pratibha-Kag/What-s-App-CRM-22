# WhatsApp CRM

Multi-tenant WhatsApp CRM workspace containing the completed React frontend (`whatsappcrm-frontend`) and the target backend directory (`whatsappcrm-backend`).

## Project Status (Verified)
- **Frontend (`whatsappcrm-frontend/`):** Complete, UI-locked **React 18 + Vite 5 + JavaScript** application using **React Router v6**, **Tailwind CSS**, **Zustand**, **TanStack Query**, and **TanStack Table v8**. Operates in standalone UI-only mode backed by mock data and `localStorage`. Production build (`npm run build`) passes (`2979` modules).
- **Backend (`whatsappcrm-backend/`):** Empty directory. Planned stack: Node.js, Express.js, TypeScript, MySQL, Prisma ORM, Redis, BullMQ, Socket.IO, JWT, and Swagger.

## Active Roles (`src/App.jsx`)
- **Super Admin (`SUPER_ADMIN`):** Platform/tenant management, global billing & message pricing, Meta Tech Partner onboarding, white-label branding, cross-tenant oversight.
- **Customer Admin (`ADMIN` / `CUSTOMER_ADMIN`):** Workspace leads, contacts, WhatsApp inbox, templates, campaigns, automations, AI sales agent, integrations, agent management, and customer wallet.
- **Agent (`AGENT` / `CUSTOMER_SUPPORT` / `SUPPORT`):** Assigned leads & triage queue, assigned inbox conversations, contacts (read-only), own reports, notifications, and profile settings.

## Quick Start (Frontend Standalone)
```bash
cd whatsappcrm-frontend
npm install
npm run dev      # http://localhost:3000
npm run build    # Production bundle -> whatsappcrm-frontend/dist
```

## Documentation Index
- [AGENTS.md](./AGENTS.md) — Agent workspace instructions and boundaries
- [docs/PRD.md](./docs/PRD.md) — Product requirements (verified UI vs. planned backend)
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System & module architecture
- [docs/DATABASE.md](./docs/DATABASE.md) — Current local storage entities & planned MySQL schema
- [docs/API.md](./docs/API.md) — Mock service layer & planned Express API contracts
- [docs/BUSINESS_RULES.md](./docs/BUSINESS_RULES.md) — Verified RBAC, wallet, messaging & automation rules
- [docs/TASKS.md](./docs/TASKS.md) — 10-phase roadmap & task backlog
- [docs/KNOWN_ISSUES.md](./docs/KNOWN_ISSUES.md) — Verified QA findings
- [docs/CHANGELOG.md](./docs/CHANGELOG.md) — Project milestones
- [docs/HANDOVER.md](./docs/HANDOVER.md) — Developer handover guide
