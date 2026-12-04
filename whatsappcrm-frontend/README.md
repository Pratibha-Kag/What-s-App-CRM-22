# WhatsApp CRM — Frontend (`whatsappcrm-frontend`)

UI-locked React frontend for the WhatsApp CRM platform. Currently operates in **standalone UI-only mode** backed by Zustand stores, `src/mock/mockData.js`, and browser `localStorage` persistence.

> **Backend Status:** The backend (`../whatsappcrm-backend`) is **not yet implemented** (currently empty). There is no live MySQL/Prisma database or real API server connected yet; `src/services/api.js` is a UI-only mock stub.

## Verified Frontend Stack
- **Core:** React `18.2.0`, Vite `5.0.8`, JavaScript (`.js` / `.jsx` — no TypeScript)
- **Routing:** React Router v6 (`react-router-dom` `^6.20.0`) via `src/App.jsx`
- **State & Data:** Zustand `^5.0.11` (`localStorage` persistence), TanStack Query `^5.90.21`, TanStack Table `^8.21.3`
- **Styling & UI:** Tailwind CSS `3.3.6`, Framer Motion, Lucide React, Recharts, jsPDF, html2canvas, qrcode.react

## Active 3-Role Architecture (`src/App.jsx`)
- `SUPER_ADMIN` (`/super-admin/*`)
- `ADMIN` / `CUSTOMER_ADMIN` (`/admin/*`)
- `AGENT` / `CUSTOMER_SUPPORT` / `SUPPORT` (`/agent/*`)

*(Legacy `src/routes/AppRoutes.jsx` and unmounted role folders are inactive.)*

## Local Setup & Build
```bash
cd whatsappcrm-frontend
npm install
npm run dev      # http://localhost:3000
npm run build    # Production bundle -> dist/
```

For full workspace documentation, architecture, and planned backend phases, see the root [README.md](../README.md) and [docs/](../docs/).
