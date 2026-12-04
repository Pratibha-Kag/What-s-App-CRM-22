# FINAL PRE-BACKEND PROJECT AUDIT REPORT
**Project:** WhatsApp CRM — Business Automation Platform (`workshop-management` v1.0.0)  
**Workspace:** `f:\whatsapp-crm`  
**Audit Mode:** Strictly Read-Only Pre-UI-Lock & Pre-Backend Audit  
**Source of Truth:**
- Client Requirement PDF: *Business Automation Platform: Feature Document* (`media_1796040614031_88f10558.pdf` — 8 feature modules `F1–F8`, 38 numbered requirements, 5 prebuilt editable automation recipes)
- Confirmed Client Meeting Requirements: Consolidated 3-role architecture (`Super Admin`, `Customer Admin`, `Agent`), Software Reselling & sharing workflow, Google Scraper retention, Light Blue LiquidGlass Glassmorphism theme, and cross-device mobile responsiveness (`320px–1920px`)
- Active & Legacy Frontend Source Code (`src/`)

---

## 1. Executive Summary

The frontend application is a **React 18 + Vite + Tailwind CSS + Zustand** single-page application styled in a finalized light-blue Glassmorphism theme across public pages, authentication, and the 3-tier role workspace (`Super Admin`, `Customer Admin`, `Agent`). It successfully demonstrates most visual workflows for omnichannel messaging, CRM leads/contacts, campaigns, trigger-based automations, AI sales agent testing, wallet billing, customer reselling, and integrations using **browser `localStorage` and mock datasets**.

However, the audit identified **critical UI defects, broken cross-module state connections, missing requirement UIs, and client scope conflicts** that must be resolved or confirmed before locking the UI for backend development:

1. **Concrete UI Bugs:**
   - **Crash bug (`CampaignWizardModal.jsx:1026–1032`):** Clicking **Send Test** throws `ReferenceError: toast is not defined` because `toast` is not imported.
   - **Broken default automations (`mockWhatsAppAutomations.js` vs `mockWhatsAppTemplates.js`):** Seeded automations/campaigns/festivals reference `tpl-101..tpl-108`, whereas `mockWhatsAppTemplates.js` uses `tmpl-101..tmpl-112`, causing all 5 prebuilt automations to fail template lookup (`useWhatsAppAutomationStore.js:514`).
   - **Dead / Misleading Header Controls (`Topbar.jsx`):** The `"Online"` status button (`L144–163`) has no click handler; the `"Search Anything"` bar (`L97–140`) only writes to `useAppStore.searchTerm`, which zero active pages read; and `"Profile Settings"` (`L224–235`) routes Customer Admins & Agents to `/settings`, which renders **Access Denied** (`Settings.jsx:41`).
   - **Missing Frontend Route RBAC (`RoleRouteGuard.jsx`):** Guards role URL prefix (`/:rolePath/...`) and session presence, but allows any logged-in role (including `AGENT`) to open `Customers`, `Billing`, `Settings`, `Users`, or `Meta Tech Partner` by typing the URL unless a page self-guards. (`MetaTechPartnerOnboarding.jsx`, `Comments.jsx`, and `Campaigns/Automations` have no internal role check).
2. **Disconnected Cross-Module State:**
   - **3 separate audience/contact stores:** `useAppStore` (`leads`, `contacts`), `useWhatsAppAudienceStore` (used by Campaigns & Automations), and `useWhatsAppStore` (Inbox conversations) do **not** sync opt-outs (`STOP`), tags, assignments, or new records.
   - **Wallet isolation:** Sending WhatsApp Inbox messages, launching Campaigns, running Automations, AI chat turns, or Google Scraper searches **never deduct from `useAppStore` Wallet Balance**. `CampaignWizardModal.jsx:1016` states balance is deducted at dispatch using hardcoded `$0.005/$0.008`, conflicting with `SuperAdminBilling` rates (`$0.018/$0.045`).
   - **External Software & AI isolation:** `ExternalSoftwareIntegrations` (`useAppStore.externalSyncPreview`) does not feed `AppointmentAutomationSection` / `PaymentAutomationSection` (`useWhatsAppAutomationStore`), and `SalesAgent` (`useWhatsAppSalesAgentStore`) does not connect to `SimpleInbox` or read live appointments/dues.
3. **Major `F1–F8` UI Gaps & Scope Conflicts:**
   - **Missing UIs:** Visual drag-and-drop workflow builder (`WA-6`), branching automation builder (`WA-3`), Meta Embedded Signup flow (`WA-1`), AI Knowledge Base upload for FAQ/PDF/Website (`AI-2`), AI human-handover controls (`AI-4`), Wallet auto-recharge mandate form (`WL-6`), Hold/Debit/Release ledger (`WL-3`), quiet hours settings (`9 PM–9 AM`), and renewal multi-interval `30/15/7/1` UI.
   - **Direct Requirement Conflict (`F3` vs Client Meeting):** Original `F3` (`LF-1..LF-3`) prohibits bulk storage/CSV export of scraped Google Places data and requires opt-in consent before campaigning. The retained `GoogleScraper.jsx` currently stores full scraped fields and exports CSV without consent gates.
   - **Legacy Code & Education Leftovers:** ~95 legacy files from an older education/care template remain in `src/`, plus education copy (`Horizon EduTech`, `transcript`, `SOP draft`, `scholarship deadline`, `Offer letter`, `ielts_score`, `counselorName`) in active mocks and modals.

**Final Recommendation Verdict:** **`CORRECTIONS REQUIRED BEFORE UI LOCK`**

---

## 2. Complete Project Architecture

### 2.1 Technology Stack (`package.json`)
- **Core UI & Build:** `react` `^18.2.0`, `react-dom` `^18.2.0`, `vite` `^5.0.8`, `@vitejs/plugin-react` `^4.2.1`
- **Routing:** `react-router-dom` `^6.20.0` (with `v7_startTransition`, `v7_relativeSplatPath` future flags in `App.jsx:135`)
- **State Management:** `zustand` `^5.0.11` (6 active stores backed by `localStorage`) + `@tanstack/react-query` `^5.90.21` (configured in `App.jsx:35–43`, used only in unused legacy pages)
- **Styling & Icons:** `tailwindcss` `^3.3.6`, `postcss` `^8.4.32`, `autoprefixer` `^10.4.16`, `clsx` `^2.1.1`, `tailwind-merge` `^3.5.0`, `class-variance-authority` `^0.7.1`, `lucide-react` `^0.575.0`, `react-icons` `^4.12.0`
- **Animations & Data Visualization:** `framer-motion` `^12.34.2`, `recharts` `^3.6.0`
- **Utilities / Export (Installed):** `date-fns` `^4.1.0`, `jspdf` `^3.0.4`, `html2canvas` `^1.4.1`, `qrcode.react` `^4.2.0`, `react-to-print` `^3.2.0`, `@tanstack/react-table` `^8.21.3` *(Note: `qrcode.react`, `jspdf`, `html2canvas`, `react-to-print`, `@tanstack/react-table` are largely unused in the active simplified routes — e.g., `Integrations.jsx` renders a placeholder icon instead of `qrcode.react`.)*

### 2.2 Folder Structure (`src/`)
- `src/main.jsx`, `src/App.jsx` — Root entrypoint, active React Router definition, React Query & `<ToastContainer />`
- `src/components/layout/` — `PublicLayout.jsx`, `PageLayout.jsx`, `Sidebar.jsx`, `Topbar.jsx` *(Legacy unused: `DashboardLayout.jsx`, `GlobalFilterBar.jsx`, `Navbar.jsx`)*
- `src/components/auth/` — `RoleRouteGuard.jsx`
- `src/components/ui/` — `Toast.jsx`
- `src/components/AIChatWidget.jsx` — Floating public AI chat launcher
- `src/components/crm/` — `LeadSourceHub.jsx`, `DuplicateReviewModal.jsx`
- `src/components/integrations/` — `ExternalConfigModal.jsx`
- `src/components/wallet/` — `WalletTransactionsPanel.jsx`, `BillingStatementModal.jsx`
- `src/components/whatsapp/` — `WhatsAppConnectModal.jsx`, `WhatsAppDisconnectModal.jsx`, `WhatsAppStatsBar.jsx`, plus subfolders:
  - `templates/` (5 modals/previews)
  - `campaigns/` (4 modals + `CsvCustomerImporter.jsx`)
  - `automations/` (19 section/modal components)
  - `sales-agent/` (3 modals)
- `src/store/` — 6 Zustand stores (`useStore.js`, `useWhatsAppStore.js`, `useWhatsAppTemplateStore.js`, `useWhatsAppCampaignStore.js`, `useWhatsAppAutomationStore.js`, `useWhatsAppAudienceStore.js`, `useWhatsAppSalesAgentStore.js` — 7 store files total)
- `src/mock/` — `mockData.js` (2,346 lines) + `src/mock/whatsapp/` (9 domain mock files)
- `src/lib/` & `src/services/` & `src/utils/` — Active: `crmUtils.js`, `walletUtils.js`, `brandingUtils.js`, `utils.js`, `birthdayUtils.js`; Legacy unused: `mockApi.js`, `services/api.js`
- `src/styles/` — Active: `index.css`, `glassmorphismLanding.css`, `glassmorphismAdmin.css`; Unused: `glassmorphismTheme.js`
- `src/pages/` — 26 actively reachable page modules vs ~75+ orphaned legacy files inside `admin/`, `counselor/`, `manager/`, `service-user/`, `super-admin/`, `support/`, `team-leader/`, `team-member/`, plus legacy root pages and `src/routes/AppRoutes.jsx`

### 2.3 Active Routes (`src/App.jsx`)
- **Public (`<PublicLayout />`):**
  - `/` -> `HomePage`
  - `/contact` -> `ContactPage`
  - `/privacy-policy`, `/privacy` -> `PrivacyPolicy`
  - `/refund-policy`, `/refund` -> `RefundPolicy`
  - `/terms-and-conditions`, `/terms` -> `TermsAndConditions`
  - `/business-info`, `/business-information` -> `BusinessInfo`
- **Auth:** `/login` -> `LoginPage` (redirects to `/${activeRolePath}/dashboard` if `hasSession`)
- **Protected (`<RoleRouteGuard />` -> `<PageLayout />` under `/:rolePath/...`):**
  - `/dashboard` -> `SimpleDashboard` (switches cleanly to `SuperAdminDashboard`, `CustomerAdminDashboard`, or `AgentDashboard`)
  - `/contacts` -> `Contacts`
  - `/leads`, `/my-leads` -> `SimpleLeads`
  - `/inbox` -> `SimpleInbox` (internally renders 4 tabs: Live Inbox, `TemplatesLibrary`, `CampaignsPage`, `AutomationsPage`)
  - `/integrations`, `/integration` -> `Integrations`
  - `/sales-agent` -> `SalesAgent`
  - `/meta-ads` -> `MetaAds`
  - `/lead-sources` -> `LeadSources` (`LeadSourceHub`)
  - `/external-integrations` -> `ExternalSoftwareIntegrations`
  - `/google-scraper`, `/google-business` -> `GoogleScraper`
  - `/customers` -> `Customers` (Super Admin only via page guard)
  - `/meta-onboarding`, `/meta-partner` -> `MetaTechPartnerOnboarding`
  - `/billing` -> `SuperAdminBilling` (Super Admin only via page guard)
  - `/wallet` -> `CustomerWallet`
  - `/users` -> `Users`
  - `/settings` -> `Settings` (Super Admin only via page guard)
  - `/reports` -> `Reports` *(Routed, no Sidebar link; linked from `CustomerAdminDashboard`)*
  - `/comments` -> `Comments` *(Routed, no Sidebar link anywhere)*
  - `/notifications` -> `Notifications` *(Linked from Topbar bell)*
  - `*` -> Redirects to `/`

### 2.4 Plain-Language Overview of How the App Currently Works
When a visitor opens the app, they land on a public Glassmorphism marketing site with a floating demo AI widget and an application form (`ContactPage`). Clicking **Portal Login** takes them to `LoginPage`, where demo credentials (or 1-click buttons for `Super Admin`, `Customer Admin`, or `Agent`) store a mock session in `localStorage`. Inside the CRM, `SimpleDashboard`, `Customers`, `CustomerWallet`, `SuperAdminBilling`, `Contacts`, `SimpleLeads`, `LeadSources`, `ExternalSoftwareIntegrations`, `GoogleScraper`, and `MetaTechPartnerOnboarding` read and write shared slices inside `useAppStore` (`localStorage`). Meanwhile, WhatsApp messaging (`SimpleInbox`), `TemplatesLibrary`, `CampaignsPage`, `AutomationsPage`, and `SalesAgent` run on five separate Zustand stores with independent `localStorage` keys, and several pages (`Integrations`, `MetaAds`, `Comments`, `Users`, `Notifications`, `Reports`) hold purely ephemeral React `useState` data that resets on refresh or never talks to the rest of the CRM.

---

## 3. Complete Start-to-End Business Flow

### 3.1 Master Platform Journey & Flow Verification
1. **Landing & Inquiry:** Visitor views `/` -> submits `/contact` (`ContactPage.jsx`) -> **DEAD END** (shows 500ms success message; does **not** create a lead in `useAppStore.leads` or trigger WhatsApp welcome).
2. **Authentication:** User opens `/login` (`LoginPage.jsx`) -> enters demo password or clicks 1-click role button (`Super Admin`, `Customer Admin`, `Agent`) -> stored in `localStorage.user` / `role` / `demo_customer_account` -> redirects to `/${rolePath}/dashboard`. *(Simulated auth, no JWT/API).*
3. **Customer Onboarding & Reselling:** `Super Admin` opens `/super-admin/customers` (`Customers.jsx`) -> adds customer workspace + optional software reselling subscription (`updateCustomerReselling`) -> persisted in `demo_customers`. **Gap:** Super Admin cannot directly switch `selectedAccount` from `/customers` into another tenant's workspace for Wallet/Leads without using hardcoded `cust-001` fallback or per-page customer selectors.
4. **Channel Integration:** Admin opens `/integrations` -> toggles `WhatsApp` or `Telegram`, or tries `Facebook`/`Instagram` (opens external login tab) -> **DISCONNECTED**: `Integrations.jsx` uses local `useState`, so connecting here does **not** connect `SimpleInbox` (`WhatsAppConnectModal` uses `useWhatsAppStore`).
5. **Lead Capture & Contacts:**
   - `GoogleScraper.jsx` simulates scraping -> imports businesses via `addCrmLead` into `useAppStore.leads` & `contacts` (**Functional**, but missing consent check & wallet deduction).
   - `LeadSourceHub.jsx` configures Sheet mapping / Ad source rules -> incoming simulator form is **commented out** (`L495–502`), though store `addCrmLead` + `DuplicateReviewModal` exist.
   - `MetaAds.jsx` edits local budget/pause state -> **DISCONNECTED** from `useAppStore.leads`.
   - Manual `Add Lead` (`SimpleLeads.jsx`) calls `addCrmLead` -> deduplicates & auto-creates corresponding contact in `Contacts.jsx`.
6. **Agent Assignment & Follow-Up:** `Customer Admin` / `Super Admin` assigns lead in `SimpleLeads.jsx` (`assignCrmLead`) -> **Functional** in `AgentDashboard.jsx` (note `AgentDashboard.jsx:62` demo fallback mixes seeded leads of `usr-005`/`usr-007` across agents).
7. **Inbox & AI Agent Communication:**
   - Agent clicks `"Chat"` in `AgentDashboard` -> opens `/agent/inbox?lead=...&phone=...` -> **BROKEN LINK**: `SimpleInbox.jsx` ignores URL params and uses static `mockWhatsAppConversations` (`conv-101..conv-106`).
   - Incoming WhatsApp messages in `SimpleInbox` do **not** invoke `SalesAgent` (`useWhatsAppSalesAgentStore`).
8. **Campaigns, Automations & Wallet:**
   - Campaigns & Automations select segments from `useWhatsAppAudienceStore` (not `useAppStore.contacts`), reference templates from `useWhatsAppTemplateStore` (seeded IDs `tpl-*` fail match against `tmpl-*`), simulate progress bars cleanly, and **never deduct from `CustomerWallet`**.
9. **Reports:** `Reports.jsx` shows static `mockDailyReports` -> **DISCONNECTED** from live Inbox, Leads, Campaigns, or selected date.

### 3.2 Text Flowcharts of Major Workflows

```text
[1] LEAD CAPTURE -> CRM -> AGENT FLOW
Public ContactPage ----(500ms mock only)----> [DEAD END: Not saved to leads]
MetaAds.jsx ----(local useState only)-------> [DEAD END: Not synced to Leads]
LeadSourceHub ----(simulator commented out)-> [UI config saved only]
GoogleScraper --(Import Selected)--> useAppStore.addCrmLead()
SimpleLeads (+ Add Lead) ----------> [Dedupe Email / Last-9-Digits Phone]
                                         |-> Writes to useAppStore.leads & .contacts
                                         |-> assignCrmLead(agentId)
                                         v
                              AgentDashboard (Displays assigned lead)
                                         |-> Click "Chat" (/agent/inbox?lead=...)
                                         v
                              SimpleInbox [IGNORES ?lead= params -> opens mock conv-101]

[2] CAMPAIGN & WALLET FLOW
CustomerWallet / SuperAdminBilling <==[LIVE SHARED in useAppStore]==> Customer Balance & Ledger
                                                                           ^
TemplatesLibrary (tmpl-*)                                                  | (NO CONNECTION!)
       +--> CampaignsPage (CampaignWizardModal) ----> simulateDelivery() --X
       +--> AutomationsPage (tpl-* MISMATCH!) ------> executeAutomation() -X

[3] INBOX & AI AGENT FLOW
SimpleInbox (useWhatsAppStore) <----(NO CONNECTION)----> SalesAgent (useWhatsAppSalesAgentStore)
   |-> Click Reply: local simulation only                  |-> Keyword matcher only (no tools/PDF KB)
   |-> STOP / Notes: local React state (lost on reload)    |-> AIChatWidget: 4 static strings (isolated)
```

---

## 4. Complete Role-Wise Audit

### 4.1 Role Consolidation & Retired Roles Verification
- **`LoginPage.jsx`:** Shows strictly 3 quick-login cards: `Super Admin`, `Customer Admin`, `Agent`.
- **Retired Role Normalization (`useStore.js:25–49`):** `ROLE_MAP` maps `MANAGER` & `TEAM_LEADER` -> `Customer Admin` (`/admin`), and `COUNSELOR`, `CUSTOMER_SUPPORT`, `SUPPORT` -> `Agent` (`/agent`).
- **`RoleRouteGuard.jsx`:** Redirects `/manager/*`, `/counselor/*`, `/team-leader/*`, `/support/*`, `/service-user/*` URLs to `/${expectedRolePath}/dashboard` when authenticated, or `/login` when unauthenticated.
- **Remaining Risks / Gaps:**
  - `mockDemoCredentials` (`mockData.js:762–796`) still accepts `support@example.com`, `manager@example.com`, `teamleader@example.com`, `counselor@example.com` (normalizing them into `Customer Admin` or `Agent`).
  - Manual `localStorage.user` tampering with `role: "SERVICE_USER"` causes `getRolePath` to return `'user'`, rendering `/user/dashboard` (`AgentDashboard` with empty sidebar).
  - **Missing Route-Level RBAC in `RoleRouteGuard.jsx`:** `RoleRouteGuard` only checks URL prefix (`super-admin`, `admin`, `agent`), not individual route permissions! An `AGENT` who types `/agent/billing`, `/agent/meta-onboarding`, `/agent/comments`, `/agent/sales-agent`, or `/agent/leads` has mixed enforcement:
    - Pages with internal `Access Denied` guards: `Customers`, `SuperAdminBilling`, `Settings`, `Users`, `ExternalSoftwareIntegrations`, `CustomerWallet` (no explicit role guard—defaults to `cust-001` via `resolveScopedCustomerId`!).
    - Pages **WITHOUT** internal guards allowing `AGENT` URL access: `MetaTechPartnerOnboarding.jsx`, `Integrations.jsx`, `SalesAgent.jsx`, `MetaAds.jsx`, `LeadSources.jsx`, `GoogleScraper.jsx`, `Comments.jsx`.

### 4.2 Role-Wise Breakdown

#### A. Super Admin (`SUPER_ADMIN`, prefix `/super-admin`)
- **Sidebar Menus (15):** `Dashboard`, `Contacts`, `Leads`, `Inbox / Connect`, `Integrations`, `Sales Agent`, `Meta & Google Ads`, `Lead Sources`, `External Software`, `Google Scraper`, `Customers`, `Meta Tech Partner`, `Wallet & Billing`, `Users`, `Settings` (+ Topbar `Notifications`; `Reports` & `Comments` routed without Sidebar link).
- **Capabilities:** Global KPI/wallet/MRR oversight, Customer CRUD + Software Reselling subscription assignment (`Customers.jsx`), Global pricing rate card & manual credit/debit adjustments (`SuperAdminBilling.jsx`), White-label branding (`Settings.jsx`), User creation (`Users.jsx`), Meta Tech Partner KYC demo (`MetaTechPartnerOnboarding.jsx`), and Customer-scoped views in Contacts/Leads/Scraper/External Software.
- **Gaps:** Inconsistent scoping across pages — `SimpleInbox`, `Integrations`, `SalesAgent`, `MetaAds` do not have a Super Admin tenant switcher (they implicitly show Apex Digital Solutions data); `Settings` branding changes apply globally via `localStorage.demo_branding` only.

#### B. Customer Admin (`ADMIN` / `CUSTOMER_ADMIN`, prefix `/admin`)
- **Sidebar Menus (12):** `Dashboard`, `Contacts`, `Leads`, `Inbox / Connect`, `Integrations`, `Sales Agent`, `Meta & Google Ads`, `Lead Sources`, `External Software`, `Google Scraper`, `Wallet & Billing` (`/admin/wallet`), `Users` (+ Topbar `Notifications`; `Reports` via Dashboard `"Lead Reports"` button).
- **Capabilities:** Workspace-scoped KPIs & chart, Customer wallet recharge simulator & usage deduction simulator (`CustomerWallet.jsx`), Lead CRUD + agent assignment + duplicate merge (`SimpleLeads.jsx`), Contacts directory + CSV export (`Contacts.jsx`), Inbox/Templates/Campaigns/Automations, Ads/Integrations/Scraper/AI Agent configuration, Agent list creation (`Users.jsx`).
- **Incorrect / Confusing Behavior:** Clicking **Profile Settings** in `Topbar` (`Topbar.jsx:225`) sends Customer Admin to `/admin/settings`, which displays **Access Denied** (`Settings.jsx:41`). Created agents in `Users.jsx` are lost on refresh and cannot log in.

#### C. Agent (`AGENT`, prefix `/agent`)
- **Sidebar Menus (4):** `Dashboard`, `Contacts`, `Leads`, `Inbox / Connect` (+ Topbar `Notifications`; `Reports` accessible via URL).
- **Capabilities & Restrictions:** View workspace contacts (`Contacts.jsx` read-only View), view & update assigned/unassigned triage leads & claim unassigned leads (`AgentDashboard.jsx`, `SimpleLeads.jsx` hides Export CSV/Add Lead/Assign dropdown for Agent), communicate in `SimpleInbox` (plus access to `Templates Library`, `Campaigns & Wizard`, and `Trigger Automations` tabs inside Inbox!).
- **Permission Gaps:**
  - An `Agent` inside `/agent/inbox` can create/delete WhatsApp Templates, launch Campaigns, and create/delete Automations because those 3 tabs are unrestricted inside `SimpleInbox.jsx:169–206`.
  - Direct URL access to `/agent/meta-onboarding`, `/agent/sales-agent`, `/agent/integrations`, `/agent/google-scraper`, `/agent/meta-ads`, `/agent/lead-sources`, `/agent/wallet` is **not blocked** by `RoleRouteGuard.jsx`.
  - Clicking **Profile Settings** in `Topbar` shows **Access Denied**.
  - `AgentDashboard.jsx:62` mixes `usr-005`/`usr-007` seeded leads across agents.

*Note on Frontend vs Backend Authorization:* All current permissions are purely client-side UI visibility / `useState` checks and trivial `localStorage` flags (`user`, `role`), completely bypassable via DevTools or URL changes until replaced by server-side JWT verification, RBAC middleware, and tenant-ID query scoping.

---

## 5. Module-Wise Data Flow Audit

For each module below, client requirement alignment, roles, data source, actions, connectivity, and backend dependencies are documented strictly from inspected source code:

1. **Public Pages (`HomePage`, `ContactPage`, `PrivacyPolicy`, `RefundPolicy`, `TermsAndConditions`, `BusinessInfo`, `AIChatWidget`)**: Support sales & Meta onboarding compliance. Static/draft content (`mockLegalCompanyInfo` in `useAppStore`); `ContactPage` form does not persist leads; `AIChatWidget` uses 4 static replies in `mockAIReplies`. Needs backend form-to-lead endpoint + client legal text sign-off. **Required** (`Home`, `Contact`, legal URLs for Meta verification).
2. **Authentication (`LoginPage`, `RoleRouteGuard`)**: Demo login matching `mockDemoCredentials`/`mockUsers` (`mockData.js`); stores session in `localStorage`. Needs real Auth API, hashed passwords, JWT/cookie refresh, and route-level RBAC. **Required**.
3. **Role Dashboards (`SuperAdminDashboard`, `CustomerAdminDashboard`, `AgentDashboard`)**: Aggregate workspace KPIs from `useAppStore` (`customers`, `walletTransactions`, `leads`, `contacts`). Note: `SuperAdminDashboard` activity feed & `AgentDashboard` AI telemetry card are static mocks. Needs backend aggregation endpoints. **Required**.
4. **Customer Management & Software Reselling (`Customers.jsx`)**: Super Admin CRUD for workspaces (`demo_customers`), status changes, and Reselling subscription plans (`updateCustomerReselling` — **Confirmed client meeting requirement**). Editing wallet balance directly skips ledger entries. Needs multi-tenant workspace & subscription backend APIs. **Required**.
5. **User Management (`Users.jsx`)**: Create Admins/Agents in **local `useState` only** (resets on reload; no Edit/Deactivate/Delete; password discarded). Needs backend User CRUD, invite flow, and auth DB sync. **Required** (must be wired to store/API & allow deactivation).
6. **Contacts (`Contacts.jsx`)**: Scoped read/search/filter/column-toggle/CSV export backed by `useAppStore.contacts` (`demo_contacts`). Missing opt-in/STOP status sync and agent ownership display. Needs shared Contacts API with opt-in history. **Required (`WA-4`, `LD-4`)**.
7. **Leads (`SimpleLeads.jsx` + `DuplicateReviewModal.jsx`)**: Search, stage filters, Add/Edit/View modal, Assign agent, consent status (`Opted In`/`Pending`/`Opted Out`), email & last-9-digit phone deduplication (`demo_leads`). Missing `next_followup_date` editing and E.164 normalization. Needs Leads API, E.164 normalization (`libphonenumber`), and SLA workflow triggers. **Required (`F8`)**.
8. **Shared Inbox (`SimpleInbox.jsx` + `useWhatsAppStore`)**: Chat list, unread/category tabs, simulated send/reply/failed-retry, Telegram visual toggle (doesn't switch backend/data), ephemeral local `internalNotesMap` & `optedOutMap`, hardcoded `"24h Window: 18h 42m"`, read-only tag, non-functional `Emoji`/`Attach` buttons, no conversation agent assignment (`WA-5`). Needs Meta Cloud API webhook + persistent conversations DB + real 24h window enforcement + inbox assignment. **Required (`F1 WA-5`, `F5 TG-3`)**.
9. **WhatsApp Templates (`TemplatesLibrary.jsx` + `useWhatsAppTemplateStore`)**: Create/Edit/Preview/Duplicate/Delete templates, variable/button builder, simulated Submit/Approve/Reject (`whatsapp_crm_templates_dev1_v1`). Missing recategorisation detection, campaign/automation auto-pause, and uses `tmpl-*` IDs incompatible with seeded `tpl-*` IDs. Needs Meta Graph Templates API sync. **Required (`WA-2`)**.
10. **Campaigns (`CampaignsPage.jsx` + `CampaignWizardModal.jsx` + `CsvCustomerImporter.jsx` + `useWhatsAppCampaignStore`)**: 5-step campaign wizard, CSV audience importer, simulated delivery telemetry, pause/cancel/manual retry. **Bug:** Send Test crashes (`toast` unimported); channel cards are static; doesn't check opt-in/quiet hours or deduct wallet. Needs scheduled campaign worker, audience query engine, Meta dispatch & atomic wallet hold/debit. **Required (`WA-4`)**.
11. **Automations & 5 Recipes (`AutomationsPage.jsx` + 19 components + `useWhatsAppAutomationStore`)**: Prebuilt editable presets (`Birthday` with 29 Feb -> 28 Feb handling, `Appointment` 24h/2h, `Fee Due` reminders with auto-stop on paid, `Festival`/`Custom`), 6-step linear `AutomationRuleBuilderModal`, duplicate prevention `checkDuplicate`, and Execution History table. **Missing:** Visual drag-and-drop canvas (`WA-6`), Pabbly HTTP/webhook steps (`WA-6`), workflow branching (`WA-3`), quiet hours (`9 PM–9 AM`), reschedule duplicate-key reset, Renewal multi-interval `30/15/7/1` UI, and `tpl-*` seeded ID fix. Needs cron/event queue engine + Meta webhook retries. **Required (`F1`)**.
12. **WhatsApp Integration (`Integrations.jsx` & `WhatsAppConnectModal.jsx`)**: Split across two disconnected UIs — `Integrations.jsx` (local toggle) vs Inbox's `WhatsAppConnectModal` (QR/phone simulation). Neither implements Meta Embedded Signup (`WA-1`), real WABA quality/tier sync, or persistent multi-tenant tokens. Needs Meta Embedded Signup OAuth SDK. **Required (`WA-1`)**.
13. **Telegram Integration (`Integrations.jsx` + `SimpleInbox.jsx`)**: Display-only hardcoded bot token, placeholder QR modal (`Send` icon instead of QR), local rate-limit display modal; no actual Telegram chat filtering/sending in Inbox. Needs Telegram Bot API `setWebhook` + `qrcode.react` QR rendering + outbound rate-limited queue (`TG-1..TG-4`). **Required (`F5`)**.
14. **Facebook & Instagram Comments/DM (`Integrations.jsx` + `Comments.jsx`)**: `Integrations.jsx` opens external Facebook/Instagram login pages only. `Comments.jsx` (unlinked in Sidebar, local `useState` only) simulates IG comment/DM keyword -> WhatsApp link reply & 7-day cooldown check. Needs Meta Graph OAuth, IG Webhooks, and Sidebar placement or merge into Lead Sources. **Required (`LD-2`, `LD-3`)**.
15. **External Software Integration (`ExternalSoftwareIntegrations.jsx` + `ExternalConfigModal.jsx`)**: Persisted in `useAppStore` (`demo_external_*`); field mapping, sync logs, failed log retry (`retryFailedSyncLog`). Scoped API key is local `useState`; Webhooks/Reconcile/Backfill are simulated `setTimeout`s; completely isolated from `AutomationsPage` appointment/payment modules. Needs REST ingestion endpoints (`/v1/upsert`), HMAC webhook verifier, nightly cron, and 2-way write-back. **Required (`F2`)**.
16. **Google Scraper / Lead Finder (`GoogleScraper.jsx`)**: Client-meeting-retained scraper backed by `useAppStore`; simulated Google Business profile connection, simulated extraction, search/filter, CSV export, and duplicate-aware CRM import (`addCrmLead`). **Conflicts with `F3` (`LF-1..LF-4`):** stores full business rows & exports CSV, skips opt-in check before import, and never tracks/deducts daily quota or wallet cost. Needs legal/client confirmation + Places API / quota backend. **Retained per Client Meeting**.
17. **Meta & Google Ads (`MetaAds.jsx`)**: Local `useState` table of 3 mock campaigns with KPI cards, local pause/resume, budget/spend-cap modal, wallet-vs-direct notice, and conversion feedback checkbox. **Missing:** OAuth connect/disconnect UI (`AD-1`), create campaign flow (`AD-5`), workflow mapping (`AD-2`), and any connection to `SimpleLeads`. Needs Meta Marketing API & Google Ads API integration. **Required (`F4`)**.
18. **Lead Sources (`LeadSources.jsx` -> `LeadSourceHub.jsx`)**: Google Sheets & Ad lead form configuration/column mapping persisted in `useAppStore`; incoming simulator form commented out (`L495–502`). Needs Google Sheets API poller (`2m` SLA, diffing, write-back), Meta Leadgen webhook, and E.164 normalization (`LD-1..LD-4`). **Required (`F8`)**.
19. **AI Sales Agent (`SalesAgent.jsx` + `useWhatsAppSalesAgentStore`)**: Provider toggle (`ChatGPT` / `Kimi`), model selector, system instructions & business hours form, keyword-matched test console, and activity transcript modal. Static informational cards for fallback, Knowledge Base (`FAQ/PDF/URL` missing), Business Tools (non-executing), Handover rules, and Monthly Cap (`$100/$14.28` hardcoded). Disconnected from `SimpleInbox`. Needs OpenAI/Moonshot adapter, vector RAG ingestion, tool-calling, handover state, and token billing. **Required (`F7`)**.
20. **Wallet & Billing (`CustomerWallet.jsx`, `SuperAdminBilling.jsx`, `BillingStatementModal.jsx`, `WalletTransactionsPanel.jsx`)**: Shared `useAppStore` ledger (`demo_wallet_transactions`), working recharge simulator, usage deduction simulator, Super Admin manual adjustments, and versioned rate card editor (`demo_message_pricing`). Missing Razorpay/Stripe gateway webhook verification (`WL-1`), Hold/Debit/Release lifecycle (`WL-3`), Auto-recharge form/mandate (`WL-6`), multi-item tax invoices, and automatic deductions from messaging/scraper. **Required (`F6`)**.
21. **Meta Tech Partner Onboarding (`MetaTechPartnerOnboarding.jsx`)**: Super Admin KYC checklist, simulated PDF uploader, permissions checklist, BSP catalog, and submission workflow simulator (`demo_meta_tech_partner`). Not listed in PDF `F1–F8` (internal onboarding demo tool; missing internal role guard). Needs client confirmation (`CLIENT CONFIRMATION`).
22. **Reports (`Reports.jsx`)**: Static `mockDailyReports` table + CSV export. Disconnected from date picker, customer scope, and Inbox/Campaign/Lead metrics; missing Sidebar link. Needs backend analytics query & Sidebar link (or replacement). **Required (Supporting)**.
23. **Notifications (`Notifications.jsx`)**: Local `useState` feed with demo agent assignment strings (`Ashiqur Rahman Apu`, etc.); resets on reload; zero store integration. Needs real notification feed/SSE/WebSocket from backend events. **Supporting**.
24. **Settings (`Settings.jsx`)**: Super Admin profile update (`updateUserProfile`), white-label company name/logo/hex colors (`setBranding`, live everywhere except active glass sidebar button override), and simulated password update modal (non-persisted). **Required (Supporting; needs Customer Admin/Agent profile self-service or Topbar link fix)**.

---

## 6. Complete Data Flow Matrix

| Module | Data Source | Processing | Data Destination | Connected Modules | Current Status | Client Requirement |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Public Pages & Contact | `mockLegalCompanyInfo` (`useAppStore`), `useState` | Validation, 500ms mock submit | Toast only (not saved) | None (dead-end form) | UI Functional / Disconnected | Supporting & Meta KYC |
| Auth (`LoginPage`) | `mockDemoCredentials`, `mockUsers` | Regex check, role normalization | `localStorage` (`user`, `role`, `demo_customer_account`) | All private routes via `RoleRouteGuard` | Simulated | Architecture (3 Roles) |
| Dashboards (3 Tiers) | `useAppStore` (`customers`, `walletTransactions`, `leads`) + static feed | KPI/chart aggregation (`Recharts`) | Visual KPIs, charts, triage claim (`assignCrmLead`) | `Customers`, `Wallet`, `Leads` | UI Functional (partial static cards) | Supporting |
| Customers & Reselling | `useAppStore.customers` (`demo_customers`) | Add/Edit/Status/Reselling CRUD | `localStorage.demo_customers`, `selectedAccount` | `SuperAdminDashboard`, `SuperAdminBilling` | UI Functional | Client Meeting (Reselling) |
| Wallet & Billing | `useAppStore` (`walletTransactions`, `messagePricing`, `customers`) | Simulated recharge/deduct/adjust, rate edits | `localStorage` (`demo_wallet_transactions`, `demo_message_pricing`) | `CustomerWallet` <-> `SuperAdminBilling` <-> Dashboards | UI Functional (Isolated from Messaging/Scraper) | `F6` (`WL-1..WL-6`) |
| Contacts | `useAppStore.contacts` (`demo_contacts`) | Search, filters, column toggle, CSV export | Download CSV | Receives auto-created rows from `addCrmLead` | UI Functional (Missing consent sync) | `WA-4`, `LD-4` |
| Leads | `useAppStore.leads` (`demo_leads`) | CRUD, dedupe modal, consent, assign agent | `localStorage.demo_leads` & `.contacts` | `AgentDashboard`, `GoogleScraper`, `LeadSources` | UI Functional | `F8` (`LD-4`) |
| Shared Inbox | `useWhatsAppStore` (`whatsapp_crm_dev1_store_v1`) | Chat send/reply/retry mocks; local STOP/Notes | `localStorage` (`messagesStore`, `conversations`); Ephemeral React state | `WhatsAppStatsBar`, `WhatsAppConnectModal` | Simulated (Isolated from CRM/AI/Wallet) | `F1` (`WA-5`), `F5` (`TG-3`) |
| Templates Library | `useWhatsAppTemplateStore` | CRUD, duplicate, submit/approve/reject mocks | `localStorage` (`whatsapp_crm_templates_dev1_v1`) | `CampaignsPage`, `AutomationsPage` (ID mismatch bug!) | UI Functional / Simulated | `F1` (`WA-2`) |
| Campaigns | `useWhatsAppCampaignStore`, `useWhatsAppAudienceStore` | 5-step wizard, CSV import, `setTimeout` delivery | `localStorage` (`whatsapp_crm_campaigns_dev1_v1`) | `TemplatesLibrary`, `AudienceStore` (**No Wallet/Contacts link**) | Simulated (`Send Test` crashes) | `F1` (`WA-4`) |
| Automations & Recipes | `useWhatsAppAutomationStore` | Rule wizard, birthday/appt/payment/festival sims | `localStorage` (`whatsapp_crm_automations_*_v1`) | `TemplatesLibrary` (blocked by `tpl-*` IDs) | UI Partial / Simulated | `F1` (`WA-3`, `WA-6`, 5 Recipes) |
| Channel Integrations | Local `useState` (`Integrations.jsx`) | Boolean toggles, external `window.open` | Local state only (resets on reload) | **None** (`useWhatsAppStore` disconnected) | UI Mockup Only | `WA-1`, `TG-1..4`, `LD-2..3` |
| IG Comments/DM | Local `useState` (`Comments.jsx`) | Keyword rule match + 7-day log check | Local state only | **None** (unlinked in Sidebar) | Simulated (Isolated) | `F8` (`LD-3`) |
| External Software | `useAppStore` (`demo_external_*`) | Config/mapping modal, sync/retry simulation | `localStorage.demo_external_*` | **None** (`AutomationsPage` isolated) | Simulated | `F2` (`INT-1..INT-4`) |
| Google Scraper | `useAppStore` (`demo_extracted_businesses`, `demo_google_*`) | Simulated scrape, CSV export, import to CRM | `localStorage`, CSV, `useAppStore.leads` | `SimpleLeads`, `Contacts` (**No Wallet/Opt-in check**) | Simulated (Conflicts w/ `F3`) | Client Meeting vs `F3` |
| Meta & Google Ads | Local `useState` (`MetaAds.jsx`) | Pause toggle, budget/cap modal, conversion toggle | Local state only | **None** | Simulated / Partial UI | `F4` (`AD-1..AD-5`) |
| Lead Sources | `useAppStore` (`leadSources`, `leadAutomationConfig`) | Sheet/Form column mapping (Simulator commented) | `localStorage` (`demo_lead_sources`) | `useAppStore.addCrmLead` (unused due to commented form) | UI Partial / Config Only | `F8` (`LD-1..LD-4`) |
| AI Sales Agent | `useWhatsAppSalesAgentStore`, `mockData.mockAIReplies` | Provider/model toggle, keyword reply console | `localStorage.whatsapp_crm_sales_agent_*` (`providers` unpersisted) | **None** (`SimpleInbox` isolated) | Simulated / Static Cards | `F7` (`AI-1..AI-5`) |
| Meta Onboarding | `useAppStore.metaTechPartnerOnboarding` | Checklist, mock PDF upload, status lifecycle | `localStorage.demo_meta_tech_partner` | **None** | Simulated Internal Demo | Not in PDF (`Client Confirm`) |
| Reports | Static `mockDailyReports` (`mockData.js`) | Static display + CSV export | CSV file | **None** (Ignores date filter & live modules) | Static Mock | Supporting |
| Notifications | Local `useState` (`Notifications.jsx`) | Search, pagination, delete row | Local state only | **None** | Static Mock | Supporting |
| Users | Local `useState` (`Users.jsx`) | Create user modal (resets on reload; no login) | Local state only | **None** | UI Stub | Supporting |
| Settings | `useAppStore` (`user`, `branding`) | Profile save, branding CSS vars, password mock | `localStorage` (`user`, `demo_branding`) | `PublicLayout`, `Topbar`, `Sidebar`, `LoginPage` | UI Functional (Branding/Profile) / Simulated (Password) | Supporting |

---

## 7. Cross-Module Connectivity Verification

Evaluation of the 10 realistic end-to-end scenarios against actual code wiring:

1. **Meta Lead Form -> CRM Lead -> Agent Assignment -> Inbox -> Follow-up:** **BROKEN.** `MetaAds.jsx` is isolated local state. Even when a lead exists in `SimpleLeads` and is assigned to an agent (`assignCrmLead` -> works in `AgentDashboard.jsx`), clicking `"Chat"` routes to `/agent/inbox?lead=...&phone=...` which `SimpleInbox.jsx` ignores (`SimpleInbox` has no `useAppStore` subscription and shows `mockWhatsAppConversations`). Follow-up dates cannot be edited in `SimpleLeads` and do not trigger Automations.
2. **Google Sheets -> Lead Import -> Duplicate Handling -> Communication:** **PARTIALLY CONNECTED / DEAD UI TRIGGER.** Column mapping saves in `useAppStore`, and `useStore.addCrmLead` + `DuplicateReviewModal` work in code, but the simulation form in `LeadSourceHub.jsx:495–502` is commented out, `addCrmLead` omits `optInText`/`optInTimestamp`/`consentStatus`, and imported leads do not automatically appear as conversations in `SimpleInbox`.
3. **WhatsApp Contact -> Conversation -> AI Response -> Human Handover:** **DISCONNECTED.** `SimpleInbox` (`useWhatsAppStore`), `Contacts` (`useAppStore`), and `SalesAgent` (`useWhatsAppSalesAgentStore`) use three separate stores. AI does not respond inside Inbox chats, and `SalesAgent` has no handover state or `"Release to AI"` button.
4. **Contact Segment -> Campaign -> Wallet Usage -> Delivery Status -> Report:** **BROKEN AT BOTH ENDS.** `CampaignsPage` pulls segments from `useWhatsAppAudienceStore` (not `useAppStore.contacts`), estimates cost with hardcoded rates instead of `messagePricing`, never checks or deducts `CustomerWallet`, and delivery metrics never update `Reports.jsx` (`mockDailyReports`).
5. **External Appointment -> Reminder Automation -> Customer Response -> Appointment Update:** **DISCONNECTED.** Appointments synced in `ExternalSoftwareIntegrations` (`useAppStore.externalSyncPreview`) do not populate `AppointmentAutomationSection` (`useWhatsAppAutomationStore.appointments`). Rescheduling in Automations also fails to reset `remindersSent` / `occurrenceKey`, so subsequent reminders get blocked by `checkDuplicate`.
6. **Invoice Due -> Payment Reminder -> Payment Received -> Reminder Stopped:** **WORKING INTERNALLY (WITHIN `useWhatsAppAutomationStore`), DISCONNECTED EXTERNALLY.** Recording full payment in `PaymentAutomationSection` sets `status: 'Paid'` and halts future reminders (`L1175–1218`). However, it is disconnected from `ExternalSoftwareIntegrations` invoices, and `PaymentReminderConfigModal.jsx:84` calls nonexistent ID `'auto-004'`.
7. **Subscription Expiry -> Renewal Reminder -> Renewal Completed:** **DISCONNECTED / STUBBED.** `Customers.jsx` manages Reselling subscriptions (`useAppStore`), while `mockWhatsAppAutomations.js:68` only defines a `'renewal'` preset metadata template — there is no subscription expiry tracker or `30/15/7/1` automation engine.
8. **Telegram Opt-in -> Conversation -> Campaign or Automation:** **DISCONNECTED.** `Integrations.jsx` Telegram connection & opt-in QR are non-persistent local UI placeholders (`Send` icon); switching `SimpleInbox` to `"Telegram (Bot API)"` still displays/sends WhatsApp mock data; `CampaignWizardModal` Telegram cards have no `onClick` handler.
9. **AI Sales Agent -> Lead Qualification -> Human Assignment:** **DISCONNECTED.** `SalesAgent.jsx` simulates keyword replies and shows static `"Capture CRM Lead"` checkmarks, but never calls `useAppStore.addCrmLead` or `assignCrmLead`.
10. **Software Reselling -> Sharing and Customer Workflow:** **WORKING WITHIN `Customers` & `SuperAdminDashboard`.** Assigning/updating a software subscription and billing cycle in `Customers.jsx` persists to `demo_customers` and dynamically updates MRR (`activeResellMrr`) and software breakdown in `SuperAdminDashboard.jsx`. (Does not auto-generate invoice entries in `SuperAdminBilling` or `walletTransactions`.)

---

## 8. Client Requirement Compliance Matrix

*Statuses used strictly per specification: `UI COMPLETE`, `UI PARTIAL`, `MISSING`, `SIMULATED`, `NOT REQUIRED`, `NEEDS CLIENT CONFIRMATION`, `UNTESTED`.*

### F1 — WhatsApp Automation and Campaigns
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WA-1** | Embedded Signup to connect number; show quality rating, limit, template status | `Integrations.jsx`, `WhatsAppConnectModal.jsx` | `SIMULATED` | Real Meta Embedded Signup UI trigger; `Integrations.jsx` lacks quality rating/limit badges & ignores `useWhatsAppStore` | Meta Embedded Signup OAuth, WABA/Phone Health Graph API | Unify `Integrations.jsx` with `useWhatsAppStore`; add Embedded Signup button |
| **WA-2** | Template builder w/ variables, media, buttons, language, approval sync; pause workflow if rejected/recategorised | `TemplatesLibrary.jsx`, `WhatsAppTemplateEditorModal.jsx` | `UI PARTIAL` | Recategorisation alert/handler; automatic pause of active campaigns/automations; fix `tpl-*` vs `tmpl-*` ID mismatch | Meta Graph Template API & Webhook (`message_template_status_update`, `template_category_update`) | Fix `tpl-*` IDs in mocks; add auto-pause on template rejection/edit |
| **WA-3** | Workflow builder: trigger -> filter -> delay -> action -> branch on reply/button | `AutomationRuleBuilderModal.jsx` | `UI PARTIAL` | Conditional branching, delay timers between steps, reply/button split paths (only linear 6-step form exists) | Workflow orchestration state machine + webhook event router | Add branching/delay steps or clarify MVP vs `WA-6` scope |
| **WA-4** | Broadcasts w/ segments, test send, cost estimate, schedule, pause, cancel | `CampaignsPage.jsx`, `CampaignWizardModal.jsx` | `UI PARTIAL` | Fix `toast` crash on Send Test; wire Telegram radio card; sync cost estimate to `messagePricing` & wallet; pull CRM Contacts | Queue scheduler, Meta Cloud Dispatch API, wallet hold/debit | Fix crash & pricing mismatch immediately before UI lock |
| **WA-5** | Shared inbox: assign, tag, notes, 24h window timer, STOP handling | `SimpleInbox.jsx` | `UI PARTIAL` | Conversation agent assignment UI; editable tags; persistent notes/STOP synced to CRM; dynamic 24h window enforcement; wire Emoji/Attach | Persistent Inbox DB, WhatsApp Webhook, STOP keyword parser | Add assign/tag UI & wire notes/STOP to store; enforce 24h rule in backend |
| **WA-6** | Visual drag-and-drop canvas, generic webhook & HTTP steps (Pabbly-style) | None | `MISSING` | Entire node-edge visual flow canvas + HTTP Request / Webhook node configuration panel | Execution DAG engine, HTTP client worker, webhook endpoints | Confirm w/ client: build visual canvas UI now or defer to Phase 2 |
| **Recipe 1** | Birthday (9:00 AM; 29 Feb -> 28 Feb; stops on opt-out; Marketing) | `BirthdayAutomationSection.jsx`, `birthdayUtils.js` | `SIMULATED` | `auto-101` template ID mismatch; quiet hours & live cron | Daily 9 AM timezone cron + opt-out gate | Fix `tpl-107` -> `tmpl-107`; wire opt-out |
| **Recipe 2** | Appointment (On booking, 24h, 2h; reschedule resets timers; Utility) | `AppointmentAutomationSection.jsx`, `AppointmentReminderConfigModal.jsx` | `UI PARTIAL` | Reschedule does not clear `remindersSent`/update occurrence key; modal ignores loaded rule timings | Booking webhook + dynamic reminder timer rescheduling | Fix reschedule key reset in `useWhatsAppAutomationStore` |
| **Recipe 3** | Fee due (7d, 1d, due day, +3d, +7d; stops on Paid; Utility) | `PaymentAutomationSection.jsx`, `PaymentReminderConfigModal.jsx` | `UI PARTIAL` | Multi-offset `7/1/0/+3/+7` schedule UI; `PaymentReminderConfigModal` calls nonexistent `'auto-004'` | Billing/invoice webhook (`paid` event halts jobs) | Fix `'auto-004'` lookup; align multi-offset schedule inputs |
| **Recipe 4** | Renewal (30, 15, 7, 1 days before expiry; stops on Renewed; Utility/Marketing) | `mockWhatsAppAutomations.js:68`, `AutomationsPage.jsx:290` | `UI PARTIAL` | Dedicated Renewal section & multi-offset `30/15/7/1` editor (tab label says Renewal but renders Festival UI) | Subscription expiry cron + external renewal webhook | Add dedicated Renewal recipe view or clearly map Custom/Renewal |
| **Recipe 5** | Custom reminder (Any date field, one-off/recurring, user-defined) | `AutomationRuleBuilderModal.jsx` | `UI PARTIAL` | Custom date field selector from CRM Contact/Lead schema; separated from Festival tab | Dynamic date-field cron evaluator | Add custom date field selector |
| **F1 Guardrails** | Dedupe, pay cancels, opt-in required, quiet hours 9 PM–9 AM, Meta temp error retry | `useWhatsAppAutomationStore.js`, `useWhatsAppStore.js` | `UI PARTIAL` | **Quiet hours (9 PM–9 AM)** missing everywhere; `sendFestivalNow` skips dedupe; no opt-in gate; auto-retry vs manual only | Policy engine, Meta error classifier, exponential backoff worker | Add Quiet Hours setting UI + enforce opt-in & backend retry |

### F2 — Connection With Your Own Software
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **INT-1** | REST API upsert contacts, appointments, invoices, subscriptions via external ID | `ExternalSoftwareIntegrations.jsx`, `ExternalConfigModal.jsx` | `SIMULATED` | Subscription mapping tab/fields; scoped API key persistence per customer | Public REST API (`/v1/upsert`), API key hash DB, idempotency cache | Add Subscriptions preview tab & persist per-customer key view |
| **INT-2** | Signed webhooks for created, updated, cancelled, paid | `ExternalSoftwareIntegrations.jsx:332` | `SIMULATED` | Webhook secret reveal/copy & signature verification test modal (currently display card only) | Inbound webhook receiver, HMAC SHA-256 verification | Keep display + add webhook secret management on backend |
| **INT-3** | Nightly pull reconciliation; initial backfill without sending | `ExternalSoftwareIntegrations.jsx:345`, `ExternalConfigModal.jsx:450` | `SIMULATED` | Backfill/Reconcile buttons only run `setTimeout` + toast; no historical log or backfill preview output | Nightly pull scheduler, external API adapters, `skipTrigger` flag | Wire simulated results into logs/preview or implement backend workers |
| **INT-4** | Write back delivery status & Confirm/Reschedule replies (60s SLA, timezone, replay) | `ExternalSoftwareIntegrations.jsx:371,679` | `SIMULATED` | Persisted `writeBackEnabled` state; connection from Inbox replies (`Confirm`/`Reschedule`) to logs | Outbound customer webhook dispatcher + DLQ replay queue | Persist write-back toggle & connect Inbox reply actions on backend |

### F3 — Google Business Lead Finder
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LF-1** | Official Places API search (category, locality, radius) + Google attribution | `GoogleScraper.jsx` | `SIMULATED` | Real Google attribution badge (`Powered by Google`); uses simulated bulk scraper flow | Google Places API (New) Text/Nearby Search integration | **CLIENT CONFIRMATION** — Align retention vs `LF-1` attribution |
| **LF-2** | Save only Place ID + owner/status/notes; fetch details when opened | `GoogleScraper.jsx`, `useStore.js` | `MISSING` *(Conflicts w/ meeting)* | Currently bulk-stores name, phone, email, address in `localStorage` | Place Details on-demand proxy (ephemeral render without DB PII cache) | **CLIENT CONFIRMATION** — Legal sign-off or switch to Place-ID-only |
| **LF-3** | Export only team-collected/licensed data; no campaign import without opt-in | `GoogleScraper.jsx:399–557` | `MISSING` *(Conflicts w/ meeting)* | CSV Export currently exports all scraped businesses; Import to Leads lacks opt-in consent gate | Export guardrails & recorded opt-in validation middleware | **CLIENT CONFIRMATION** — Add opt-in gate / clarify legal CSV policy |
| **LF-4** | Daily search quota & API cost charged to wallet | `GoogleScraper.jsx` | `MISSING` | Daily quota counter UI & wallet balance check/deduction on search (`simulateMessageDeduction` unused) | Quota rate-limiter + atomic wallet debit per Places API call | Add Quota UI & connect search cost to Customer Wallet |

### F4 — Meta and Google Ads
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AD-1** | OAuth connect for Meta & Google ad accounts | `MetaAds.jsx:171–209` | `SIMULATED` | Interactive Connect/Disconnect/Switch Account buttons (static `"OAuth Connected"` badge only) | Meta Marketing OAuth, Google Ads Developer Token OAuth | Add Connect/Disconnect OAuth triggers in UI |
| **AD-2** | Real-time capture from Google Lead Forms into workflows | `MetaAds.jsx`, `LeadSourceHub.jsx` | `UI PARTIAL` | Workflow selector/trigger binding on Google Ads lead forms (`MetaAds` lacks form mapping; `LeadSourceHub` has static field mapping only) | Google Ads Lead Form Webhook receiver & workflow dispatcher | Connect Google Lead Forms to Automation workflow selector |
| **AD-3** | Dashboard: spend, leads, CPL, replies, bookings by campaign (currency/tz/sync) | `MetaAds.jsx:212–340` | `SIMULATED` | Dynamic `lastSync` update; isolated from real Leads/Inbox/Booking counts | Meta Insights API + Google Ads Reporting API sync cron | Connect to backend Ads Insights sync |
| **AD-4** | Click-to-WhatsApp ad attribution & conversion feedback | `MetaAds.jsx:241–263` | `UI PARTIAL` | Event mapping UI (`Lead`, `Schedule`, `Purchase`), conversion pixel/CAPI feedback log | Meta Conversions API (`CAPI`) & Google Offline Conversions API | Add event mapping drawer on backend readiness |
| **AD-5** | Create, pause, budget ads in-app w/ spend caps, confirmation & direct billing | `MetaAds.jsx:305–421` | `UI PARTIAL` | **No "Create Ad Campaign" form/modal** (can only pause or edit budget/spend cap on 3 seeded rows) | Meta Ads & Google Ads Campaign Mutation APIs (direct billing) | Add `Create Ad Campaign` modal before UI lock |

### F5 — Telegram Automation
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TG-1** | Connect customer-owned bot token; verify & store encrypted | `Integrations.jsx:95–171` | `UI PARTIAL` | **No input field to paste/edit a bot token**; hardcoded token in local `useState` | Encrypted credential vault + Telegram `getMe` / `setWebhook` | Add bot token input field + persist via store/API |
| **TG-2** | Opt-in link & QR mapping chat to contact | `Integrations.jsx:231–265` | `UI PARTIAL` | Modal renders placeholder `<Send />` icon instead of actual scannable QR (`qrcode.react` is installed!) | Dynamic `/start` payload token mapper -> CRM Contact creation | Render real QR via `qrcode.react` |
| **TG-3** | Same triggers, recipes & inbox as WhatsApp; commands & buttons | `SimpleInbox.jsx:263`, `CampaignWizardModal.jsx:394` | `UI PARTIAL` | Inbox Telegram switch doesn't filter/change channel; Campaign Telegram card is unclickable; no `/command` or inline keyboard builder | Unified Omnichannel Inbox schema + Telegram Bot webhook & callback handler | Wire channel filtering, Campaign channel toggle, & command/button inputs |
| **TG-4** | Queue respects 1/s chat, 20/m group, ~30/s bulk; 429 retry; block status | `Integrations.jsx:268–335` | `UI PARTIAL` | Queue modal closes cleanly without persistence; Inbox doesn't show `Blocked/Unreachable` bot contact badge | Redis/BullMQ rate-limited Telegram dispatcher + `429 retry_after` & `403` handler | Persist queue toggles & add Unreachable status badge in Inbox |

### F6 — Customer Wallet
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WL-1** | Recharge via UPI/card/net banking through payment gateway; webhook credit only | `CustomerWallet.jsx:367–495, 639–780` | `SIMULATED` | Real Razorpay/Stripe checkout trigger & pending-to-verified webhook state | Payment Gateway Orders API + HMAC-verified webhook handler w/ idempotency | Replace simulator modal with Payment Gateway SDK on backend |
| **WL-2** | Append-only ledger: recharge, hold, debit, release, refund, adjustment | `useStore.js:372–698`, `WalletTransactionsPanel.jsx` | `UI PARTIAL` | Filter dropdown only offers `Recharge/Deduction/Credit/Debit` (missing `Hold/Release/Refund`); direct balance edit in `Customers.jsx` bypasses ledger | Immutable DB ledger table + SQL/transaction locks | Expose Hold/Release/Refund filter types & remove non-ledger balance edit |
| **WL-3** | Hold on send, debit on billable delivery, release on failure | None | `MISSING` | Wallet balance isn't reserved/deducted/released on Inbox, Campaign, Automation, AI, or Scraper events | Message send reservation (`HOLD`), delivery webhook (`DEBIT`), fail (`RELEASE`) | Wire backend billing pipeline; align UI cost displays |
| **WL-4** | Versioned rate card: channel cost + margin, AI, Lead Finder, subscription | `SuperAdminBilling.jsx:475–551`, `useStore.js` | `UI PARTIAL` | UI edits WhatsApp category unit prices + AI/Scraper pricing inputs missing margin split & versioning history | Versioned `rate_cards` table (`effective_from`, base cost + markup) | Expand rate card UI for AI tokens, Lead Finder, & effective dates |
| **WL-5** | GST invoice, low-balance alerts, campaign pause at zero | `BillingStatementModal.jsx`, `CustomerWallet.jsx` | `UI PARTIAL` | Hardcoded single-txn 18% GST preview only; missing monthly consolidated GST invoice PDF download & auto-pause hook | GST PDF generator (`SAC 998413`), balance threshold notifier, campaign auto-pauser | Add real monthly GST statement export & campaign zero-balance pause trigger |
| **WL-6** | Auto-recharge with mandate & monthly spend cap | `CustomerWallet.jsx:464–491` | `MISSING` *(Static UI only)* | Static display card (`$50/$250/$1500`); no form controls to enable/disable or edit threshold/cap | Payment Gateway e-Mandate / Standing Instruction API + monthly cap check | Make Auto-Recharge & Spend Cap configurable in UI |

### F7 — AI Agent (Kimi or ChatGPT Models)
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AI-1** | Provider-neutral layer for OpenAI & Moonshot per customer + outage fallback | `SalesAgent.jsx`, `ProviderConfigModal.jsx` | `UI PARTIAL` | Model provider switcher doesn't persist `providers`; fallback card is static text; missing `gpt-6.2-sol`/`Kimi K3.1 Pro` model IDs from PDF | Provider adapter (OpenAI + Moonshot API keys/routing) + circuit-breaker fallback | Persist provider config, align model names, wire outage fallback |
| **AI-2** | Knowledge from FAQs, PDFs & website; answers only from it | `SalesAgent.jsx:397` | `MISSING` *(Static badge only)* | No FAQ CRUD, no PDF uploader, no website URL crawler input (only plain business textarea) | Vector DB / RAG ingestion pipeline, PDF parser, prompt-injection sanitizer | Build Knowledge Base management UI (FAQs, PDF upload, Website URLs) |
| **AI-3** | Tools: check slots, book/reschedule, show dues, capture lead | `SalesAgent.jsx:408` | `MISSING` *(Static badges only)* | Zero tool execution; doesn't read appointments/invoices or call `addCrmLead` | Function-calling / Tool runtime connected to CRM DB & booking slots | Wire live AI tools on backend + show tool call trace in Test Console |
| **AI-4** | Handoff on request, low confidence, complaint, or 2 failed turns; stay off until released | `SalesAgent.jsx:432` | `MISSING` *(Static card only)* | No per-conversation `aiPaused` state, no `"Human Handover Active"` banner or `"Release to AI"` button in `SimpleInbox` | Classifier confidence/sentiment check + per-chat `ai_active` lock flag | Add AI Handoff banner & `"Release Back to AI"` control in `SimpleInbox` |
| **AI-5** | Test console, transcripts, token cost/chat, monthly cap + medical/abroad disclosures | `SalesAgent.jsx`, `ActivityDetailModal.jsx` | `UI PARTIAL` | Token cost/chat & monthly budget cap (`$100/$14.28`) are hardcoded text; missing medical-refusal & abroad-data disclosure | Token usage ledger + budget limiter + safety system prompt & disclosure banner | Make cap editable, log per-chat token cost, add safety disclosures |

### F8 — Google Sheets and Instagram Leads to WhatsApp
| Requirement ID | Client Requirement | Existing Page / Component | UI Status | Missing Elements | Backend Dependency | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LD-1** | Connect Sheet, map columns, detect new/changed rows, write back status | `LeadSourceHub.jsx:426–480` | `UI PARTIAL` | Incoming simulator commented out; no Sheet row diffing preview, write-back status column selector, or old-row skip setting | Google Sheets OAuth, 2-min polling worker, row-hash diffing, Sheet write-back | Add write-back column selector & "Skip existing rows on connect" toggle |
| **LD-2** | Instagram & Facebook Lead Form -> instant approved WhatsApp template | `LeadSourceHub.jsx`, `Integrations.jsx` | `UI PARTIAL` | No approved WhatsApp template picker on Lead Form trigger; Facebook connect only opens `login.php` | Meta Leadgen Webhook (`<60s`), auto-template dispatch, stop-on-reply | Add WhatsApp template dropdown + delay rule to Lead Automation card |
| **LD-3** | Instagram comment or DM keyword -> reply on IG with WhatsApp link (1/7 days) | `Comments.jsx` | `SIMULATED` | Persisted store state (uses local `useState`), Sidebar navigation link (`Comments` is hidden from menu!), and true 7-day timestamp check | Instagram Graph Comment & Messaging Webhooks + 7-day reply cooldown DB | Decide placement (`Sidebar` vs inside `Lead Sources`/`Integrations`) & persist state |
| **LD-4** | Normalise phone to E.164, deduplicate, assign owner, start follow-up sequence | `useStore.js:768–929`, `LeadSourceHub.jsx` | `UI PARTIAL` | E.164 normalization missing in `addCrmLead`; `optInText`/`optInTimestamp` omitted on save; multi-step sequence missing; dedupe ignores `customerId` | E.164 parser, tenant-scoped dedupe index, consent ledger, follow-up sequence queue | Fix E.164, consent persistence, and tenant-scoped dedupe |

### Client Meeting Confirmed Scope Items
| Requirement | Existing Page / Component | UI Status | Notes / Conflicts |
| :--- | :--- | :--- | :--- |
| **3-Role Architecture (`Super Admin`, `Customer Admin`, `Agent`)** | `LoginPage.jsx`, `Sidebar.jsx`, `SimpleDashboard.jsx` | `UI PARTIAL` | Active nav uses 3 roles, but `mockDemoCredentials` retains retired role logins & `RoleRouteGuard` lacks per-route permissions |
| **Software Reselling & Sharing Workflow** | `Customers.jsx`, `SuperAdminDashboard.jsx` | `UI COMPLETE` | Persisted end-to-end between Customer Resell modal and Super Admin KPIs; needs backend invoice linkage |
| **Google Scraper Retention** | `GoogleScraper.jsx` | `SIMULATED` / `CLIENT CONFIRMATION` | Retained per meeting, but **directly conflicts** with PDF `F3` (`LF-1..LF-3` ban on bulk storage/CSV export & requires opt-in + wallet quota `LF-4`) |
| **Glassmorphism Theme** | `glassmorphismLanding.css`, `glassmorphismAdmin.css`, all active pages | `UI COMPLETE` | Verified consistent across active public/login/admin/agent/inbox pages after `Reports.jsx` & `GoogleScraper.jsx` fixes |
| **Complete Mobile Responsiveness (`320px–1920px`)** | All active pages | `UI COMPLETE` | Verified via Playwright across `320`, `360`, `390`, `430`, `768`, `1024`, `1440px` (`0` overflow/clipping on tested active routes) |

---

## 9. Unnecessary Features and Scope Creep Report

| Item & Location | Observation | Classification | Recommendation |
| :--- | :--- | :--- | :--- |
| **`MetaTechPartnerOnboarding.jsx` + Sidebar link** (`Sidebar.jsx:91–95`) | Internal simulated Meta BSP/Partner onboarding sandbox with competitor BSP list (Twilio, Gupshup, etc.). Not in PDF `F1–F8`. | **CLIENT CONFIRMATION** | Confirm whether Super Admin needs this showcase page or if it should be commented out before production. |
| **Legacy Commented-out Marketing & Education Blocks** (`HomePage.jsx:115, 283, 441, 549`; `ContactPage.jsx:128–157`; `SalesAgent.jsx:195, 232, 300, 350, 378`; `LeadSourceHub.jsx:495–502`) | Unverified metrics (`99.9% SLA`), university marquee (`Harvard`), fake testimonials, education dropdowns (`Target Destination`, `Qualification`), duplicate buttons. | **COMMENT OUT** *(Already commented — keep hidden & strip dead state keys)* | Permanently delete dead commented JSX + unused state keys (`ContactPage` L11, `HomePage` mousePosition, `LeadSourceHub` L111–194) during final cleanup. |
| **Education-Specific Terminology in Active Code & Mocks** (`mockData.js:154,218,228,248,521,789,1136,1381,1455,1472,1639,1890,1912,1956`; `useStore.js:832–834`; `mockWhatsAppConversations.js`; `mockWhatsAppAppointments.js`; `mockWhatsAppFestivals.js`; `mockWhatsAppPayments.js`; `AppointmentRescheduleModal.jsx:115`; `CampaignWizardModal.jsx:472`; `CsvCustomerImporter.jsx:126`) | Mock copy still talks about `"transcript & SOP draft"`, `"scholarship deadline"`, `"Offer letter"`, `"German B1 proficiency"`, `"visa document collection"`, `"Horizon EduTech"`, `"CampusBridge LMS"`, `"BrightWave Academy"`, `"Global Study Academic Services"`, `"Onboarding Workshop"`, `"academic goals"`, `"student"`, `ielts_score`, `academic_background`, `counselorName`. | **IMPROVE** | Replace all remaining education/study-abroad copy and `counselorName`/`ielts_score` identifiers with clean B2B/SaaS sample data before client demo/lock. |
| **Retired Role Aliases & Credentials** (`mockData.js:762–796`; `useStore.js:25–49,184`; `Sidebar.jsx:124`; `Topbar.jsx:23`; `PageLayout.jsx:14`) | Credentials for `manager@`, `counselor@`, `teamleader@`, `support@` and role strings `MANAGER`, `COUNSELOR`, `TEAM_LEADER`, `SERVICE_USER` remain active in normalization/login. | **COMMENT OUT / REMOVE** | Remove retired demo credentials from `mockDemoCredentials` and restrict `ROLE_MAP` strictly to the 3 approved roles. |
| **Static Non-Functional Demo Buttons** (`SimpleInbox.jsx` `Emoji`/`Attach` L808–809; `Topbar.jsx` `"Online"` button L144–163 & `"Search Anything"` Cmd+K bar L97–140; `Integrations.jsx` `open('login.php')` L188,220) | Buttons/inputs present in UI that either do nothing, read no active page, or open generic third-party login pages. | **IMPROVE / COMMENT OUT** | Either implement Emoji picker / Attachment upload / working Topbar Search modal & Online status toggle or clearly mark/disable pending backend. |
| **Internal Test / Simulation Controls (`SimpleInbox` `Simulate Reply`, `Simulate STOP`, `Test Failed Msg`; `AutomationsPage` `Simulate External Trigger`; `CustomerWallet` `Simulate Usage Deduction`; `GoogleScraper` `Simulate Sync`)** | Developer QA controls embedded in client UI alongside production workflows. | **CLIENT CONFIRMATION** | Confirm which demo simulators stay for pre-backend client walkthroughs vs hide behind a `DEMO_MODE` flag for backend phase. |
| **Unused Layout & Branding Dead Code** (`Sidebar.jsx:259` `isCustomPrimary` blocked by `isGlassSidebar`; `HomePage.jsx:33` `mousePosition`; `Settings.jsx` global `demo_branding` affecting login) | Dead/non-applying code or unclear scope (whether White-Label branding is global platform vs per-customer). | **CLIENT CONFIRMATION / CLEANUP** | Clarify multi-tenant branding behavior and remove dead `mousePosition`. |

---

## 10. Duplicate and Legacy Components

### 10.1 Duplicate / Overlapping Functionality in Active App
1. **Channel Integration Duplication (`Integrations.jsx` vs `WhatsAppConnectModal.jsx` in `SimpleInbox.jsx`):** Both connect WhatsApp using completely disconnected states (`useState` vs `useWhatsAppStore`). **Classification: MERGE.**
2. **Contacts / Audiences / Leads Fragmentation (`Contacts.jsx` vs `useWhatsAppAudienceStore` vs `SimpleLeads.jsx` vs `SimpleInbox.jsx`):** 3 separate contact/lead lists with incompatible IDs/fields and zero opt-out sync. **Classification: MERGE / UNIFY.**
3. **Instagram Lead Automation (`Comments.jsx` vs `LeadSourceHub.jsx` vs `Integrations.jsx`):** IG Page connect is in `Integrations.jsx`, IG Lead Form config is in `LeadSourceHub.jsx`, and IG Comment/DM keyword automation is hidden on an unlinked route `/comments` (`Comments.jsx`). **Classification: MERGE / LINK IN NAV.**
4. **Wallet Deduction Rate Mismatch (`CustomerWallet.jsx` vs `CampaignWizardModal.jsx:1012`):** Wallet rate card uses `$0.018/$0.045`, while Campaign wizard hardcodes `$0.005/$0.008` and ignores Wallet balance. **Classification: IMPROVE / UNIFY.**
5. **Dual Renewal / Festival Automation UI (`AutomationsPage.jsx:290` & `605`):** The `"Custom & Renewal Reminders"` tab renders `FestivalAutomationSection` (`Festivals Merged`) while `Renewal` recipe (`30/15/7/1`) lacks a dedicated workflow editor. **Classification: IMPROVE / SPLIT.**

### 10.2 Unmounted Legacy Components (`~95+ Files`, `LEGACY` — Safe to Archive/Delete Later)
Not imported anywhere in `src/App.jsx`:
- **Legacy Routers & Auth (3):** `src/routes/AppRoutes.jsx`, `src/pages/auth/Login.jsx`, `src/pages/auth/Signup.jsx`
- **Legacy Layout & Theme Helpers (4):** `src/components/layout/DashboardLayout.jsx`, `src/components/layout/GlobalFilterBar.jsx`, `src/components/layout/Navbar.jsx`, `src/styles/glassmorphismTheme.js`
- **Legacy API & Hooks (4):** `src/lib/mockApi.js`, `src/services/api.js` *(check if unused — not imported by active `App.jsx` pages)*, `src/hooks/useCrmMutations.js`, `src/hooks/useManagerActions.js`, `src/hooks/useTeamLeaderActions.js`
- **Legacy Root Pages (18):** `AdminAIConfig.jsx`, `AdminDashboard.jsx`, `AIQualification.jsx`, `AnalyticsPage.jsx`, `AutomationsPage.jsx` *(2-line wrapper)*, `CallLogging.jsx`, `CampaignsPage.jsx` *(2-line wrapper)*, `CounselorDashboard.jsx`, `CrmIntegration.jsx`, `CustomerSupportDashboard.jsx`, `Dashboard.jsx`, `Inbox.jsx`, `Leads.jsx`, `ReportsPage.jsx`, `RoutingRules.jsx`, `TeamLeaderDashboard.jsx`, `UserManagement.jsx`, `WorkingHours.jsx`
- **Retired Role Page Folders (54 files):**
  - `src/pages/admin/` (12 files incl. `Invoicing.jsx`, `Rota.jsx`, `ChannelSetup.jsx`, `ServiceUsers.jsx`, etc. — older care/staff rota domain!)
  - `src/pages/service-user/` (7 files: `Medication.jsx`, `CareProgram.jsx`, `Attendance.jsx`, etc.)
  - `src/pages/team-member/` (8 files: `DailyRota.jsx`, `MyShifts.jsx`, `AbsencesHoliday.jsx`, etc.)
  - `src/pages/manager/` (7 files)
  - `src/pages/super-admin/` (8 files)
  - `src/pages/team-leader/` (6 files)
  - `src/pages/counselor/` (3 files)
  - `src/pages/support/` (3 files)

---

## 11. Missing and Incomplete UI Functionality (Summary List)

1. **`CampaignWizardModal.jsx:1026` Runtime Crash:** `"Send Test"` button calls `toast.success(...)` without importing `toast`.
2. **Broken Seeded Automation/Campaign Template Links:** `mockWhatsAppAutomations.js`, `mockWhatsAppCampaigns.js`, `mockWhatsAppFestivals.js` use `tpl-101..108` instead of `tmpl-101..112`.
3. **`PaymentReminderConfigModal.jsx:84` Dead Trigger:** Calls `executeAutomation('auto-004', ...)` which does not exist.
4. **Topbar UX Breakages (`Topbar.jsx`):** `Profile Settings` routes Customer Admin & Agent to Access Denied; `"Search Anything"` (`Cmd+K`) affects no active page; `"Online"` dropdown has no click handler/menu.
5. **Unreachable Active Routes:** `/comments` (`Comments.jsx`) has **no link anywhere in `Sidebar.jsx`, `Topbar.jsx`, or `Integrations.jsx`**. `/reports` (`Reports.jsx`) has no Sidebar link.
6. **Missing `F1` Visual Workflow UIs:** Visual drag-and-drop canvas (`WA-6`), Pabbly webhook/HTTP action steps (`WA-6`), branching automation builder (`WA-3`), Meta Embedded Signup flow (`WA-1`), and Quiet Hours (`9 PM–9 AM`) controls.
7. **Missing `F4` / `F5` / `F6` / `F7` Controls:** `MetaAds` "Create Campaign" & OAuth connect controls; `Integrations.jsx` editable Telegram Bot Token field & real QR code; `CustomerWallet` Hold/Release/Refund filter & Auto-Recharge Mandate settings; `SalesAgent` Knowledge Base (FAQ/PDF/Website) uploader & `SimpleInbox` AI Human-Handover / Release UI.
8. **Missing `Users.jsx` Management Capabilities:** Persisting new users, Edit, Activate/Deactivate, Delete, and Password Reset.

---

## 12. Frontend Interaction Audit

| Feature Category | Functional Frontend UI | Simulated (`setTimeout`/Local Mock) | Broken / Non-Functional / Misleading |
| :--- | :--- | :--- | :--- |
| **CRUD (Add/Edit/View/Delete)** | Customers, Reselling, Leads, Templates, Automations, Campaigns, Meta Onboarding Docs | Users (`Users.jsx` resets on reload; no Edit/Delete), Notifications (resets on reload) | `SimpleInbox` Notes & Tag (`tag` read-only, `notes` lost on reload); `Customers.jsx` Edit Wallet bypasses ledger |
| **Search, Filters & Sorting** | Contacts (`useMemo`, columns), Leads, Customers, Templates, Campaigns, Automations, Google Scraper, Wallet Ledger | Notifications (local only) | **`Topbar` Global Search** (dead across all active pages); **`Reports` Date Picker** (doesn't filter rows); **`SimpleInbox` Telegram Tab** (doesn't filter WhatsApp chats) |
| **Dropdowns, Tabs & Validation** | `Customers`, `CustomerWallet`, `SimpleLeads`, `MetaAds` spend-cap validation, `Settings` branding hex/file checks | `Settings` Password Modal (shows success without saving); `ContactPage` form (not saved to CRM) | `CampaignWizardModal` WhatsApp/Telegram channel cards have no `onClick`; `Topbar` Online pill has no click handler |
| **Import & Export** | `Contacts` Export CSV, `GoogleScraper` Export CSV + Duplicate-checked Import to Leads, `Reports` Export CSV, `CsvCustomerImporter` | `BillingStatementModal` Print (`window.print()`) | `BillingStatementModal` `"Save Statement Preview"` only shows toast; `GoogleScraper` Import lacks opt-in consent check |
| **Wizards & Modals** | `AutomationRuleBuilderModal`, `ExternalConfigModal`, `WhatsAppTemplateEditorModal`, `DuplicateReviewModal` | `WhatsAppConnectModal`, `CampaignWizardModal` Launch, `AutomationTestRunModal` | **`CampaignWizardModal` `"Send Test"` throws `ReferenceError: toast is not defined`** |
| **Empty States & Feedback** | Consistent empty tables/states and `<ToastContainer />` toasts across all active pages | All success/error toasts represent mock state only | Error states mostly simulated via explicit `"Simulate Fail/Error"` checkboxes |

---

## 13. Theme and Responsiveness Status

- **Glassmorphism Visual Theme (Verified Post-Final-Fix):**
  - Read-only CSS & Playwright screenshot inspection verified genuine translucent frosted glass panels (`backdrop-filter: blur(...)`), luminous translucent borders, diffused light-blue pastel aurora background, translucent frosted Sidebar & Topbar, and consistent color balance across all Public pages, `/login`, Super Admin routes (including `/reports` & `/google-scraper` after final fixes), Customer Admin, Agent, and Inbox sub-modules at `1440px` desktop and `390px` mobile (`0` opaque white cards or unstyled dark containers on inspected routes).
- **Desktop-to-Mobile Responsiveness & Feature Parity (Verified Prior/Up-To Final Theme Patch):**
  - Playwright checks across **`320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, and `1440px`** confirmed `0` horizontal page overflow and `0` clipped controls on Public pages, `/login`, all Super Admin routes (`/super-admin/inbox` checked before `1024px` header fix; shared `SimpleInbox` verified via `/admin/inbox` after fix), all Customer Admin routes (incl. `/admin/reports`, `/admin/inbox`), Agent routes, and Inbox `Templates`/`Campaigns`/`Automations` tabs (`Templates`/`Campaigns` checked prior to `SimpleInbox` `1024px` 1-line button-wrap edit).
  - Mobile Inbox parity restored (`Test Failed Msg`, `Quick Reply`, `24h Window`, contact tag, and `Metrics` telemetry drawer).
  - **Previously Untested Areas:** Legacy unlinked `/comments` route across 7 widths, `SuperAdmin` `/inbox` post-final edit, and opening every individual secondary modal at all 7 widths (5 primary modals were verified at `320px`: Add Customer, Add User, Add Lead, Create Campaign, Create Template).

---

## 14. Future Backend Dependency Map

To transition the locked UI into production without breaking frontend assumptions, the backend must deliver:

1. **Authentication, RBAC & Multi-Tenancy:**
   - Endpoints: `POST /api/auth/login`, `/refresh`, `/logout`, `/password-reset`, `GET /api/auth/me`.
   - Middleware: JWT validation + strict 3-role RBAC matrix (`SUPER_ADMIN`, `CUSTOMER_ADMIN`, `AGENT`) enforcing tenant isolation (`workspace_id` / `customer_id`) on every query/mutation (never trusting client `role` or `selectedAccount`).
2. **Core Database Entities & Relationships:**
   - `workspaces/customers` (plan, software_subscription, status, quota, wallet_balance) -> `users` (role, workspace_id, active) -> `leads` (E.164 phone, email, stage, source, assigned_agent_id, consent_status, opt_in_text, opt_in_timestamp) <-> `contacts` (unified contact identity, opt_out_at, tags) -> `conversations` & `messages` (channel, direction, status, 24h_window_expires_at, assigned_agent_id, internal_notes, ai_active) -> `templates` (meta_template_id, status, category) -> `campaigns` & `campaign_recipients` -> `automations` & `automation_logs` (occurrence_key, dedupe_unique_index) -> `wallet_ledger` (append-only immutable rows linked to usage records).
3. **External APIs & Signed Webhooks:**
   - **Meta:** Embedded Signup OAuth (`WA-1`), Graph Templates sync & category/status webhooks (`WA-2`), Cloud API send + delivery/read webhooks (`WA-5`), Leadgen Webhooks (`LD-2`), Instagram Comments/DM Webhooks w/ 7-day cooldown table (`LD-3`), Marketing Insights + Conversions API (`AD-1..AD-5`).
   - **Telegram:** Encrypted Bot Token storage, `setWebhook` registration, Contact `/start` opt-in mapper, rate-limited dispatcher (`1/s` chat, `20/m` group, `~30/s` bulk) handling `429 retry_after` and `403` blocked status (`TG-1..TG-4`).
   - **Google:** Places API proxy + quota tracking (`F3` subject to client legal resolution), Google Sheets OAuth + 2-minute row-diff poller + status write-back (`LD-1`), Google Ads OAuth & Lead Form webhooks (`AD-1..AD-3`).
   - **External Customer Software (`F2`):** Versioned REST `/v1/upsert` API w/ rotatable customer API keys + `X-Idempotency-Key` cache, inbound HMAC SHA-256 webhooks (`created`, `updated`, `cancelled`, `paid`), nightly reconciliation cron, and outbound reply write-back queue.
   - **Payment Gateway (`F6`):** UPI/Card/Netbanking checkout + HMAC webhook idempotency crediting `wallet_ledger`, GST PDF invoice generation, and e-Mandate auto-recharge (`WL-1..WL-6`).
   - **AI Layer (`F7`):** Provider-neutral OpenAI / Moonshot (`Kimi`) adapter with outage circuit breaker, vector RAG over FAQs/PDFs/URLs with prompt-injection guards, CRM/booking tool-calling, sentiment/low-confidence human handover lock, per-chat token cost ledger, and budget cap enforcement.
4. **Workers, Queues, Security & Compliance:**
   - Background cron/queue workers (BullMQ/Celery/Temporal) enforcing **default quiet hours (9 PM–9 AM local timezone)**, `YYYY-MM-DD` / occurrence deduplication (`29 Feb -> 28 Feb`), payment/cancellation halt checks, temporary-vs-permanent Meta error retry with exponential backoff, encrypted PII/API tokens at rest, and immutable audit logs.

---

## 15. Final UI Correction Checklist

### Priority 1: Mandatory Corrections Before UI Lock
- [ ] **Fix crash bug in `CampaignWizardModal.jsx:1026–1032`:** Import `toast` so clicking **Send Test** doesn't throw `ReferenceError`.
- [ ] **Fix seeded template ID mismatch (`tpl-*` -> `tmpl-*`)** across `mockWhatsAppAutomations.js`, `mockWhatsAppCampaigns.js`, `mockWhatsAppFestivals.js`, and fix nonexistent `'auto-004'` call in `PaymentReminderConfigModal.jsx:84`.
- [ ] **Fix `Topbar.jsx` broken controls:** Scope `"Profile Settings"` link cleanly (or enable Profile edit card on `Settings.jsx` for Admin/Agent instead of Access Denied), implement or remove non-functional `"Online"` chevron button & dead `"Search Anything"` input.
- [ ] **Enforce route-level RBAC in `RoleRouteGuard.jsx` / `App.jsx`:** Block `AGENT` from accessing `MetaTechPartnerOnboarding`, `SalesAgent`, `Integrations`, `MetaAds`, `LeadSources`, `GoogleScraper`, `Comments`, `CustomerWallet`, and remove `Manager`/`Counselor`/`Team Leader` credentials from `mockDemoCredentials`.
- [ ] **Unify & persist `Users.jsx`, `Notifications.jsx`, `Reports.jsx`, `Integrations.jsx`, and `SimpleInbox.jsx` (`Notes`/`STOP`/Tags/Assign):** Eliminate refresh data loss, link `Comments.jsx` & `Reports.jsx` into navigation (or clarify merge), and fix `AgentDashboard` `"Chat"` deep-link + demo lead leak (`L62`).
- [ ] **Align Wallet pricing & cost calculation:** Unify `CampaignWizardModal.jsx` hardcoded `$0.005/$0.008` with `useStore.messagePricing`, enforce opt-in consent check & `useAppStore.contacts` / `useWhatsAppAudienceStore` parity, and replace education/study-abroad mock leftovers.
- [ ] **Fix Appointment reschedule duplicate reset (`useWhatsAppAutomationStore.js:855`):** Clear prior reminder keys or include rescheduled date in `occurrenceKey`.

### Priority 2: Unnecessary / Confusing UI Recommended for Commenting Out (Pre-Lock)
- [ ] Comment out or remove dead `Topbar` `"Online"` status chevron button unless status-switching is added.
- [ ] Remove dead state/code behind already-commented blocks (`ContactPage.jsx` academic keys, `LeadSourceHub.jsx` dead `handleSimulateIncoming` handler, `HomePage.jsx` unused `mousePosition`).
- [ ] Clean out unused ~95 legacy route/role files after archiving/verifying `git` history (or clearly mark `/legacy` outside active build graph) so backend devs don't build APIs for dead pages (`Invoicing.jsx`, `Rota.jsx`, `Leads.jsx`, `AdminDashboard.jsx`, etc.).

### Priority 3: Items Requiring Client Confirmation (See §16)
- [ ] Resolve `F3` Google Scraper conflict, `WA-6` Pabbly visual canvas timing, `F7` AI Knowledge/Handover UI depth, `MetaTechPartnerOnboarding` retention, `Comments.jsx` placement, and dev simulator toggles.

### Priority 4: Backend-Only Requirements (Should NOT Block Frontend Lock)
- [ ] Real Meta Embedded Signup OAuth SDK, Meta CAPI/Graph APIs, Google Ads Developer Token & Sheets API poller, Telegram Bot API queue (`1/s`, `20/m`, `30/s`), Razorpay/Stripe payment gateway webhooks, Hold/Debit/Release atomic SQL ledger, OpenAI/Moonshot server adapters & RAG vector DB, HMAC webhooks & nightly reconciliation cron, JWT auth & DB tenant isolation.

### Priority 5: Optional Improvements (Not Required for Lock)
- [ ] Bundle code-splitting (`React.lazy` per route to eliminate Vite `>500 kB` chunk warning).
- [ ] Render actual QR code in `Integrations.jsx` Telegram modal via installed `qrcode.react`.
- [ ] Add multi-page print/PDF invoice download on `BillingStatementModal.jsx` using installed `jspdf`.

---

## 16. Client Confirmation Requirements

Before locking UI and starting backend implementation, explicit client sign-off is required on:

1. **Google Scraper (`GoogleScraper.jsx`) vs Original Document `F3` (`LF-1..LF-3`):**
   - Does the client accept legal/compliance responsibility to keep bulk storage and CSV export of scraped Google businesses (as built per client meeting), OR must the UI switch to `F3` Place-ID-only view + opt-in gate + daily wallet quota (`LF-4`)?
2. **Visual Drag-and-Drop Builder (`WA-6`) & Branching (`WA-3`):**
   - Should the visual Pabbly-style drag-and-drop workflow canvas with HTTP/webhook steps (`WA-6`) and branching (`WA-3`) be designed and locked inside the UI **now**, or deferred to Phase 2 while locking the current 6-step `AutomationRuleBuilderModal`?
3. **Renewal (`30/15/7/1`) vs Festival Reminders & Quiet Hours UI:**
   - Confirm adding dedicated UI for Renewal `30/15/7/1` offsets (currently merged visually into the Festival tab) and `9 PM–9 AM` Quiet Hours configuration.
4. **AI Agent Depth Before Lock (`F7`):**
   - Should FAQ CRUD, PDF upload, Website URL input (`AI-2`), per-chat Human Handover banner + `"Release to AI"` button in Inbox (`AI-4`), editable Monthly Cap, and Medical/Data-Abroad disclosures (`AI-5`) be added to the UI now before lock?
5. **In-App Simulator Buttons & Extra Modules:**
   - Keep `MetaTechPartnerOnboarding.jsx` in Super Admin, or hide it?
   - Should `Agent` have access to Create/Delete Templates, Campaigns, and Automations inside `Inbox / Connect`, or only view/send Inbox chats?
   - Where should `Comments.jsx` (IG comment/DM automation `LD-3`) live in navigation (`Sidebar` item vs sub-tab inside `Integrations` / `Lead Sources`)?
   - Keep simulation buttons (`Simulate Reply`, `Simulate STOP`, `Test Failed Msg`, `Simulate External Trigger`, `Simulate Usage Deduction`) visible for demos or hide them before production backend integration?
6. **Public Legal Pages (`PrivacyPolicy`, `TermsAndConditions`, `RefundPolicy`, `BusinessInfo`) & `White-Label Settings`:**
   - Approve real legal entity name, jurisdiction, support emails, and domain URLs (replacing draft notices and `kiaansoftwaredemo.shop`), and confirm whether Branding (`Settings.jsx`) is platform-global or per-customer workspace.

---

## 17. Final UI Lock Recommendation

### Final Verdict: **`CORRECTIONS REQUIRED BEFORE UI LOCK`**

**Justification:** While the **visual Glassmorphism theme** and **cross-device responsiveness (`320px–1440px`)** are strong and ready, the application is **not ready to freeze the UI for backend development** until:
1. Reproducible runtime & logic defects are fixed (`CampaignWizardModal` `Send Test` crash, `tpl-*`/`tmpl-*` automation template ID mismatch, `PaymentReminderConfigModal` `'auto-004'`, `AgentDashboard` demo lead fallback, `Topbar` broken `"Profile Settings"` / `"Online"` / Search bar, Appointment reschedule dedupe key).
2. Route-level RBAC guards (`RoleRouteGuard.jsx`) and Agent Inbox sub-tab permissions match the finalized 3-role matrix, and unlinked active modules (`Reports`, `Comments`) + ephemeral pages (`Users`, `Notifications`, `Integrations`) are cleanly connected.
3. Missing required UI controls (`F1` WA-1/WA-3/WA-6/Renewal/Quiet Hours, `F4` Create Ad/OAuth, `F5` Bot token input/QR/channel filter, `F6` Auto-recharge inputs, `F7` AI KB upload/Handover UI) and the `F3` Google Scraper legal/storage conflict receive client sign-off and resolution.


---

## 18. Role-Based Data Visibility, Permission & Multi-Tenant Isolation Audit

### 18.1 Frontend Visibility Controls vs Future Backend Security
All authorization and workspace scoping in the current SPA is **purely presentation-level (`localStorage` + React UI hiding)**:
- **`RoleRouteGuard.jsx` (`L21–47`):** Verifies only that `localStorage.user` is a JSON object with `.role`, `isAuthenticated === true`, and URL `:rolePath === getRolePath(role)`. It performs **zero per-route role authorization** inside `/:rolePath/*` (`App.jsx:84–110`).
- **Zustand Store Actions (`useStore.js` & all 6 `useWhatsApp*Store.js` files):** **Zero store actions** check `state.role`, `state.user?.accountId`, `assigned_to`, or token claims before mutating state or `localStorage`.
- **Fallback Risk (`crmUtils.js:61–70`):** `resolveScopedCustomerId` silently defaults `ADMIN`, `CUSTOMER_ADMIN`, and `AGENT` to `'cust-001'` (`Apex Digital Solutions`) whenever `selectedAccount` is absent or `'platform'`.
- **Session Tampering:** Modifying `localStorage.user`, `localStorage.role`, or `localStorage.demo_customer_account` switches roles or customer tenants on page reload; setting `role: "SERVICE_USER"` hits `getRolePath` fallback `'user'`, rendering `/user/dashboard` (`AgentDashboard`) with an empty sidebar.
- **Conclusion:** Frontend filtering is suitable only for UI presentation/UX and **must not** be relied on for tenant isolation or data protection; the backend must derive `tenant_id`, `user_id`, and `role` strictly from verified server-side auth tokens (`JWT` / session) on every API query, mutation, export, search, webhook, and WebSocket channel.

---

### 18.2 Detailed Isolation & Permission Findings (Code-Verified)

1. **Global Unscoped Zustand Stores (Complete Cross-Tenant & Cross-Agent Leakage):**
   - All 6 WhatsApp stores (`useWhatsAppStore` -> `whatsapp_crm_dev1_store_v1`; `useWhatsAppTemplateStore` -> `whatsapp_crm_templates_dev1_v1`; `useWhatsAppCampaignStore` -> `whatsapp_crm_campaigns_dev1_v1`; `useWhatsAppAudienceStore` -> `whatsapp_crm_audiences_dev1_v1`; `useWhatsAppAutomationStore` -> 8 keys `whatsapp_crm_automations_*`; `useWhatsAppSalesAgentStore` -> 3 keys `whatsapp_crm_sales_agent_*`) have **zero `workspaceId`, `accountId`, `assigned_to`, or `role` scoping**. Every tenant and every Agent shares the exact same conversations, internal notes, templates, campaigns, audiences, automations, appointments, invoices, execution logs, AI prompts, and chat transcripts.
   - Note: `customerId` inside `mockWhatsAppAppointments.js` (`aud-001..016`) and `mockWhatsAppPayments.js` (`cust-101..113`) identifies **end-payer contacts**, not SaaS customer workspaces (`cust-001..006`).
   - In `useStore.js`, `leadSources` (`demo_lead_sources`), `leadAutomationConfig` (`demo_lead_automation`), and `metaTechPartnerOnboarding` (`demo_meta_tech_partner`) are **global singletons** shared across workspaces rather than tenant-keyed maps.

2. **Shared Dummy Data & Fallback Leakage Across Dashboards & Modules:**
   - **`AgentDashboard.jsx` (`L49–76`):**
     - `workspaceLeads`: If `selectedAccount` is missing/`platform`, returns ALL leads; if tenant has 0 leads (`scoped.length === 0`), **falls back to exposing ALL companies' leads** (`L52`).
     - `assignedLeads`: Hardcoded `if (['usr-007', 'usr-005'].includes(l.assigned_to)) return true` (`L62`) causes any agent to see leads assigned to both Michael Chang (`usr-007`) and Rahul Kapoor (`usr-005`, spanning `cust-002..cust-004`).
     - `triageLeads`: Filters `l.stage === 'New'` (`L74`), pulling already-assigned `'New'` leads (e.g., lead `108` owned by `usr-005`) and allowing `handleClaimLead` (`L123`) to reassign them.
     - AI Auto-Reply Telemetry card (`L454–491`) renders hardcoded dummy records (`Priya Sharma`, `Omar Farooq`, `Fatima Al-Zahra`).
   - **`SuperAdminDashboard.jsx` (`L434–448`):** Recent Customer Activity renders static `mockCustomerActivityFeed` instead of live tenant activity.
   - **`MetaAds.jsx` (`L25–74, 185, 204`):** Hardcodes `Apex Digital HQ (act_491823901)` and Google CID `481-902-1823` globally for every customer/role.
   - **`Comments.jsx` (`L20–78, 197`):** Hardcodes `@ApexDigitalHQ`, `wa.me/15552108840`, and local activity logs for all tenants.
   - **`Reports.jsx` (`L15`):** Always displays global `mockDailyReports` (`Rahul Kapoor`, `Priya Sharma`, `Amina Al-Mansoor`, `Elena Rostova`) ignoring `role`, `customerId`, and `selectedDate`.
   - **`Notifications.jsx` (`L5–12`):** Always shows unscoped hardcoded notifications (`Agent jubi max`, `Ashiqur Rahman Apu`, etc.) to all users.

3. **Direct URL Permission Bypasses (`App.jsx:84–110` vs `Sidebar.jsx`):**
   Even though `Sidebar.jsx` hides administrative links, any logged-in **Agent** (or **Customer Admin** where Super Admin-only) can open these routes directly by URL because they lack internal `canView` checks:
   - `/agent/meta-onboarding`, `/agent/meta-partner`, `/admin/meta-onboarding`, `/admin/meta-partner` (`MetaTechPartnerOnboarding.jsx` — displays `"Super Admin Access Only"` at `L190` and destructures `role` at `L67` without checking it! Customer Admins and Agents can view platform KYC/Meta IDs and mutate `demo_meta_tech_partner`, which logs `performedBy: 'Super Admin'`!).
   - `/agent/integrations` (`Integrations.jsx` — lets Agents view Telegram username/opt-in QR, connect/disconnect WhatsApp/Telegram, edit rate limits).
   - `/agent/sales-agent` (`SalesAgent.jsx` — lets Agents toggle AI agent, switch OpenAI/Kimi providers, edit prompts, read all chat logs).
   - `/agent/meta-ads` (`MetaAds.jsx` — lets Agents pause/resume ads and modify budgets/spend caps).
   - `/agent/lead-sources` (`LeadSources.jsx` / `LeadSourceHub.jsx` — lets Agents view/edit global Sheet IDs, Meta/Google Ad IDs, webhook keys, and automation settings).
   - `/agent/google-scraper` (`GoogleScraper.jsx` — lets Agents run scraping, delete records, import leads, and export CSVs).
   - `/:rolePath/comments` (`Comments.jsx` — unlisted route accessible to all 3 roles).
   - `/agent/inbox` (`SimpleInbox.jsx` — exposes `Templates Library`, `Campaigns & Wizard`, `Trigger Automations`, and global WhatsApp `Connect`/`Disconnect` to Agents).

4. **Missing Agent Assignment Filtering & Incorrect CRUD Permissions:**
   - **`Contacts.jsx`:** Scoped by `customerId`, but has **zero `assigned_to` filtering**; Agents see **and can CSV-export** all contacts in the company (`L108–153`).
   - **`SimpleLeads.jsx`:** Agents see their assigned leads + unassigned company leads (`L380–397`), can **Edit** unassigned leads (`L824`), and can **Export CSV** (`L579–585`) of visible leads. Moreover, the Customer Admin agent-assignment dropdown (`L369–371`, `L717`) lists `AGENT` users from global `mockUsers` **without filtering by `customerId`**, allowing cross-company agent assignment (similarly in `LeadSourceHub.jsx:198`).
   - **`Customers.jsx` (`L704–721`):** Direct `walletBalance` edit in Edit Customer overwrites balance without appending to `walletTransactions`.
   - **`Users.jsx` (`L61–101`):** Collects passwords and discards them; stores created users only in volatile React `useState`; missing Edit/Deactivate/Delete controls.

5. **Retired Role Access Risks:**
   - `mockDemoCredentials` (`mockData.js:762–796`) retains active demo login credentials for `support@example.com`, `manager@example.com`, `teamleader@example.com`, and `counselor@example.com` (normalized via `ROLE_MAP` into `Customer Admin` or `Agent`).
   - `mockDemoCredentials` also has a role inconsistency: `usr-003` & `usr-004` are `AGENT` in `mockUsers` (`L9–10`) but `ADMIN` in `mockDemoCredentials` (`L771–787`), and `allowedAccountIds` is never checked.

6. **Sensitive Credentials & Data Exposure:**
   - **Bundle Credentials (`mockData.js:706–797`):** Plaintext demo passwords (`Super@123`, `Admin@123`, `Demo@123`) imported into `LoginPage.jsx` and `Users.jsx` (and hardcoded fallback `'Demo@123'` at `LoginPage.jsx:206`).
   - **Telegram Bot Token (`Integrations.jsx:10`):** Plaintext `tgBotToken = '7129384751:AAF-98kL1qZ4uN2_ExampleTokenEncrypted'` in component state.
   - **Webhook Keys & External Tokens:** `LeadSourceHub.jsx` stores `webhookKey` (`gads_demo_token_9021`) & `spreadsheetId` in global `leadSources`; `ExternalConfigModal.jsx:36, 217` uses shared `defaultKey` tokens across customers and supports plaintext reveal; `ExternalSoftwareIntegrations.jsx:85` keeps `apiKey` in local state without resetting when Super Admin switches `selectedCustomerId`!
   - **Platform Regulatory Identifiers:** `MetaTechPartnerOnboarding.jsx` (`CIN`, `D-U-N-S`, `bmId`, `metaAppId`, passport PDF mock) is exposed via URL bypass; `public/BusinessInfo.jsx` renders draft `CIN`/`GSTIN`/`D-U-N-S`/Meta IDs publicly.

7. **Leakage via Search, Deduplication, Exports, Reports & Notifications:**
   - **Cross-Tenant Deduplication (`useStore.js:725–818, 931–965`; `crmUtils.js:20–56`):** `findDuplicateMatch`, `detectDuplicateLead`, `addCrmLead`, and `mergeDuplicateLead` match email/phone globally across **ALL companies** (`state.leads`, `state.contacts`), returning cross-tenant PII (`existingLead`/`existingContact`), silently skipping contact creation when another customer owns that email/phone, and potentially merging/overwriting another customer's record! (`GoogleScraper.jsx:462` triggers this too.)
   - **Exports:** `Reports.jsx` CSV export exposes multi-company/all-agent metrics to Agents & Customer Admins; `Contacts.jsx` & `SimpleLeads.jsx` allow Agents to bulk export CSV; `GoogleScraper.jsx` allows bulk export of scraped contact PII without opt-in (`F3` violation).

---

### 18.3 Complete Role-Based Data Visibility, Permission & Isolation Matrix

| Module | Data Owner | Data Source | Super Admin Access | Customer Admin Access | Agent Access | CRUD Permissions (Current) | Restricted Data | Current Implementation | Identified Issues | Expected Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Public Pages** (`Home`, `Contact`, `Legal/*`, `AIChatWidget`) | Platform | `mockLegalCompanyInfo` (`useAppStore`), static | Public / View | Public / View | Public / View | Create contact inquiry (500ms mock) | Internal legal/app IDs on Draft pages | Draft `CIN/GSTIN/DUNS/Meta IDs` shown publicly; `ContactPage` doesn't save to CRM | Draft regulatory IDs public; dead-end inquiry form | Finalize approved public company info; persist inquiry leads |
| **Login & Session** (`LoginPage`, `RoleRouteGuard`) | Auth Service | `mockDemoCredentials`, `mockUsers`, `localStorage` | Full platform demo login | Scoped workspace demo login | Scoped agent demo login | Session init/logout | Plaintext passwords in `mockDemoCredentials` | Client-side password check; stores `user`/`role`/`selectedAccount` in `localStorage` | Plaintext passwords; retired role logins (`manager@`, `counselor@`); unused `allowedAccountIds`; no per-route guard | Server-issued JWT + HTTP-only cookies; strict 3 roles; server-verified route permissions |
| **Super Admin Dashboard** (`SuperAdminDashboard`) | Platform | `useAppStore` (`customers`, `walletTransactions`) + static feed | Full global read | Redirected to `CustomerAdminDashboard` | Redirected to `AgentDashboard` | Read / Filter (`All Status`, `All Software`) | Global revenue/balances vs non-SuperAdmin | Rendered only when `roleKey === 'SUPER_ADMIN'` in `SimpleDashboard` | Activity feed uses static `mockCustomerActivityFeed` instead of live events | Super Admin only; live aggregated tenant telemetry & real audit feed |
| **Customer Admin Dashboard** (`CustomerAdminDashboard`) | Customer Workspace | `useAppStore.customers`, `walletTransactions`, `messagePricing` | Redirected to `SuperAdminDashboard` | Own workspace read | Redirected to `AgentDashboard` | Read / Navigate (`Manage Wallet`, `Lead Reports`) | Other companies' KPIs/wallets | Matches `selectedAccount.id` (fallback `cust-001`) | Does not verify `customer.id === user.accountId`; falls back to `cust-001` | Strict `tenant_id` match from auth session; zero fallback |
| **Agent Dashboard** (`AgentDashboard`) | Workspace / Agent | `useAppStore.leads`, static AI feed | Redirected | Redirected | Assigned + triage leads read, stage/notes edit | Claim lead, update stage, add `internal_notes` | Other agents' & other companies' leads | Filters `workspaceLeads` & `assignedLeads` client-side | Empty tenant falls back to ALL `leads` (`L52`); hardcodes `['usr-007','usr-005']` (`L62`); triage shows already-assigned `'New'` leads; `"Chat"` query params ignored | Agent sees only own workspace unassigned `'New'` triage + personally assigned leads; `"Chat"` opens matching conversation |
| **Customers & Reselling** (`Customers.jsx`) | Platform / Customer | `useAppStore.customers` (`demo_customers`) | Full CRUD + Reselling + Status | Access Denied | Access Denied | Super Admin: Add, Edit, View, Set Status, Assign Reselling | Tenant billing/contracts from Admin & Agent | `canView = role === 'SUPER_ADMIN'` checks in page | `filteredCustomers` runs before guard; Edit Wallet overwrites balance without ledger entry; store actions lack guard | Super Admin only; wallet adjustments go strictly through ledger; backend authorization |
| **Users Management** (`Users.jsx`) | Platform / Workspace | `mockUsers`, `mockDemoCredentials`, local `DEFAULT_USER_ACCOUNT_MAP` + `useState` | View/Add Customer Admins & Agents | View/Add Agents in own workspace | Access Denied | Add user modal (volatile local state only) | `SUPER_ADMIN` accounts; user passwords; other companies' users | Page checks `canView`; Admin sees `accountId === activeCustomerId` agents | **New users not persisted**; passwords collected & discarded; no Edit/Deactivate/Delete; imports `mockDemoCredentials` w/ passwords | Tenant-scoped persisted User CRUD (Add/Edit/Deactivate/Reset) with hashed server credentials |
| **Contacts** (`Contacts.jsx`) | Customer Workspace | `useAppStore.contacts` (`demo_contacts`) | All customers (w/ filter dropdown) | Own workspace contacts only | **All workspace contacts** + CSV export | View modal, filter, Export CSV | Contacts from other companies; bulk export by Agent (confirm!) | `resolveScopedCustomerId` scopes workspace | Agent sees ALL company contacts (no `assigned_to` filter) & can bulk CSV export; fallback to `cust-001`; no opt-in/STOP column | Customer Admin: own company; Agent: assigned contacts only (confirm CSV export policy); Super Admin: authorized access only |
| **Leads** (`SimpleLeads.jsx` + `DuplicateReviewModal`) | Customer Workspace | `useAppStore.leads`, `mockUsers`, `useAppStore` dedupe | All customers (w/ filter) | Own workspace full CRUD + Assign | Own assigned + unassigned leads; Add/Edit/Export | Create, Edit, Merge duplicate, Assign (Admin+), Export CSV | Other companies' leads; other agents' assigned leads | Client filter checks `assigned_to` or unassigned | **Global dedupe leaks cross-company leads/contacts**; Assign dropdown lists agents from ALL companies; Agent can edit unassigned leads & export CSV | Strict per-company deduplication & agent list; Agent edits only own assigned leads (claim before edit); confirm CSV export |
| **Shared Inbox** (`SimpleInbox.jsx` + `useWhatsAppStore`) | Customer Workspace / Agent | `useWhatsAppStore` (`whatsapp_crm_dev1_store_v1`), local state | Shared global demo store | **Same global store!** | **Same global store!** (+ Channel connect + Management tabs!) | Send/Reply/Retry, Toggle STOP/Notes (ephemeral), **Connect/Disconnect WABA** | Other companies' chats, other agents' private notes/chats, WABA connect keys | **Zero role check, zero `customerId`, zero `assigned_to` filtering** | All tenants/agents share 6 chats; Agent can access Connect/Disconnect WABA + `Templates`/`Campaigns`/`Automations` tabs; Notes & STOP lost on refresh | Tenant-isolated conversations; Agent sees only assigned (or explicitly shared queue) chats; no WABA disconnect or admin tabs for Agent unless authorized |
| **WhatsApp Templates** (`TemplatesLibrary.jsx`) | Customer Workspace | `useWhatsAppTemplateStore` (`whatsapp_crm_templates_dev1_v1`) | Shared global store | Same global store | **Full Create/Edit/Delete/Approve!** | Create, Edit, Duplicate, Delete, Submit, Approve/Reject, Reset | Meta template mutations (should be Admin+); other companies' templates | No `customerId`, no `canView` role guard | Agents can delete/approve templates inside Inbox tab; all companies share 1 list; `tmpl-*` vs `tpl-*` bug | Tenant-scoped templates; Admin creates/manages, Agent views approved templates only (confirm!) |
| **Campaigns** (`CampaignsPage.jsx`) | Customer Workspace | `useWhatsAppCampaignStore` & `useWhatsAppAudienceStore` | Shared global store | Same global store | **Full Create/Launch/Pause/Delete!** | Create Wizard, CSV Import, Launch, Pause/Resume, Cancel, Delete | Bulk dispatch & wallet spend by unauthorized Agent; other tenants | No `customerId`, no `canView` role guard | **Agents can launch/delete bulk campaigns**; shared global audience/campaigns; CSV/Wizard decoupled from `useAppStore.contacts` & Wallet; `Send Test` crashes | Tenant-scoped campaigns tied to Customer Contacts & Wallet; restricted to Customer Admin (+ authorized Super Admin) |
| **Automations & 5 Recipes** (`AutomationsPage.jsx` + 19 components) | Customer Workspace | `useWhatsAppAutomationStore` (8 global `localStorage` keys) | Shared global store | Same global store | **Full Create/Edit/Delete/Payment/Reschedule!** | Rule CRUD, Trigger test, Appointment reschedule/cancel, Invoice record payment | Financial payment records & automation workflows from Agent; other tenants | No `customerId`, no `canView` role guard | **Agents can alter automation rules & record/reset financial invoice payments** inside Inbox tab; shared globally across tenants | Tenant-scoped workflows & logs; restricted to Customer Admin; Agent only interacts w/ assigned follow-up tasks |
| **Channel Integrations** (`Integrations.jsx`) | Customer Workspace | Local `useState` (plus `useWhatsAppStore` separately) | Global UI mock | Global UI mock | **URL Bypass: Full Access!** | Toggle WA/TG, View Opt-in Link/QR, Edit TG limits, FB/IG links | `tgBotToken` (plaintext L10), Channel connect/disconnect by Agent | Missing `canView` guard; hidden only in `Sidebar.jsx` | Agent can open `/agent/integrations` via URL; plaintext token in state; resets on refresh; disconnected from Inbox | Restricted to Customer Admin (& authorized Super Admin); encrypted bot tokens stored server-side only |
| **IG Comments/DM** (`Comments.jsx`) | Customer Workspace | Local `useState` (`DEFAULT_KEYWORD_RULES`) | Full access (unlisted) | Full access (unlisted) | **URL Bypass: Full Access!** | Add/Toggle/Delete keyword rules, Run simulation | Social automation config from Agent; other companies | Routed at `/:rolePath/comments` with **no `canView` guard** & no Sidebar link | Agent URL bypass; hardcodes `@ApexDigitalHQ`; resets on reload | Linked properly in Admin menu; tenant-isolated; blocked for Agent |
| **External Software** (`ExternalSoftwareIntegrations.jsx` + `ExternalConfigModal`) | Customer Workspace | `useAppStore` (`demo_external_*`) | All customers (switcher + matrix) | Own workspace only | Access Denied | Toggle, Configure mapping/key, Sync, Reconcile, Retry failed log | Secret API keys, webhook secrets, other companies' ERPs | `canView = SuperAdmin || CustomerAdmin`; customer-keyed in store | **Stale `apiKey` prefix when Super Admin switches customers**; shared `defaultKey` tokens across tenants; store `retryFailedSyncLog` has no tenant check | Strict per-tenant encrypted keys; masked secret UX; Customer Admin sees own workspace only; blocked for Agent |
| **Google Scraper / Lead Finder** (`GoogleScraper.jsx`) | Customer Workspace | `useAppStore` (`demo_google_*`, `demo_extracted_*`) | All customers (switcher + matrix) | Own workspace | **URL Bypass: Full Access!** | Connect/Disconnect Google, Run Scraper, Delete rows, CSV Export, CRM Import | Other companies; bulk scraped export by Agent; cross-tenant dedupe | Uses `resolveScopedCustomerId`, **zero role check (`canView`)** | **Agent can open `/agent/google-scraper` via URL, run scrapes, delete records, and export CSV**; import runs global cross-tenant dedupe (`detectDuplicateLead`) | Blocked for Agent; tenant-scoped dedupe; resolve `F3` Place-ID-only & opt-in conflict w/ client |
| **Meta & Google Ads** (`MetaAds.jsx`) | Customer Workspace | Local `useState` (`INITIAL_CAMPAIGNS`) | Hardcoded global mock | Same hardcoded mock | **URL Bypass: Full Access!** | Pause/Resume campaigns, Edit Budget/Spend Cap, Toggle CAPI | Ad accounts, spend caps & budget edits from Agent; other companies | **No `canView` guard**, hidden only in `Sidebar.jsx` | Agent URL bypass; hardcodes Apex `act_491823901` & `481-902-1823` globally for every customer | Restricted to Customer Admin (& authorized Super Admin); tenant-scoped OAuth ad accounts |
| **Lead Sources** (`LeadSources.jsx` -> `LeadSourceHub`) | Customer Workspace | `useAppStore.leadSources`, `leadAutomationConfig`, `mockUsers` | Global singleton | Same global singleton | **URL Bypass: Full Access!** | Edit Meta/Google/Sheet config & column maps, Toggle source, Edit automation rule | Webhook keys (`gads_demo_token_9021`), Sheet IDs, Ad IDs from Agent; other tenants | **No `canView` guard**, zero `customerId` scoping in `useStore.js` | **Agent URL bypass**; all Customer Admins overwrite the same global config; assignee list leaks global `mockUsers` | Restricted to Customer Admin (& authorized Super Admin); strict per-tenant config & assignee list |
| **AI Sales Agent** (`SalesAgent.jsx`) | Customer Workspace | `useWhatsAppSalesAgentStore` | Shared global store | Same global store | **URL Bypass: Full Access!** | Toggle AI, Switch OpenAI/Kimi, Edit prompts/info, Run test console, View activity | System prompts, AI provider config, all customer transcripts from Agent/other tenants | **No `canView` guard**, zero `customerId` scoping | **Agent URL bypass**; transcripts & AI prompts shared globally across all customers; `providers` unpersisted | Restricted to Customer Admin (& authorized Super Admin) for config; Agent only triggers/releases handover in assigned chats |
| **Wallet & Billing** (`CustomerWallet` & `SuperAdminBilling`) | Platform / Customer | `useAppStore.customers`, `walletTransactions`, `messagePricing` | `SuperAdminBilling`: Global wallets, credit/debit, Rate card | `CustomerWallet`: Own wallet balance, recharge, statement | Access Denied on both pages | Super Admin: Adjust wallet, Edit pricing; Admin: Recharge/Deduct sim, Print GST invoice | Financial ledger, GST details, other companies' balances & rate margin from Agent/other Admins | Page-level `canView` blocks cross-role UI access (`CustomerWallet` renders `SuperAdminBilling` for Super Admin) | Fallback in `CustomerWallet` resolves `cust-001` before early return; `useStore` ledger actions lack auth checks; direct balance edit in `Customers` skips ledger | Server-verified tenant wallet & immutable ledger; GST invoices scoped strictly to owning customer |
| **Meta Tech Partner Onboarding** (`MetaTechPartnerOnboarding.jsx`) | Platform (Super Admin) | `useAppStore.metaTechPartnerOnboarding` | Full KYC checklist/docs/submit | **CRITICAL URL Bypass: Full Read/Write!** | **CRITICAL URL Bypass: Full Read/Write!** | Edit legal CIN/DUNS/Meta App/BM IDs, Upload/Delete PDFs, Toggle perms, Approve/Reject | Platform legal docs (`director_passport_authorized.pdf`), Meta App/BM IDs from Admins & Agents | Displays `"Super Admin Access Only"` badge (`L190`), **destructures `role` at `L67` & NEVER checks it!** | Any Admin or Agent typing `/admin/meta-onboarding` or `/agent/meta-onboarding` can read & mutate Super Admin data (logged falsely as `'Super Admin'`) | Strictly locked to `SUPER_ADMIN` at route guard & backend (or commented out if internal demo only) |
| **Reports** (`Reports.jsx`) | Workspace / Agent | Static `mockDailyReports` | Global mock read + CSV | Global mock read + CSV | **Multi-Tenant & Cross-Agent Leak + CSV Export!** | Filter date (UI filename only), Export CSV | Other companies' KPIs & other agents' performance from Agent/Admin | `canView` permits all 3 roles; reads static `mockDailyReports` directly | **Every Customer Admin & Agent sees and can export all agents across companies**, ignoring tenant & date | Super Admin: global/per-tenant; Customer Admin: own company agents only; Agent: **personal performance metrics only** (confirm CSV export) |
| **Notifications** (`Notifications.jsx`) | User / Workspace | Local `useState` (`INITIAL_NOTIFICATIONS`) | Global mock | Same global mock | Same global mock | Search, Paginate, Delete item, Restore Demo Feed | Workspace/agent alerts across tenants & unrelated agents | Does not read `useAppStore` or check `role`/`customerId`/`userId` | All roles/tenants see identical hardcoded demo alerts; resets on reload | User- & tenant-scoped notification stream filtered by role visibility |
| **Settings & Branding** (`Settings.jsx`) | Platform / Personal Profile | `useAppStore.user`, `branding` | Full Profile + Global White-Label Branding + Password sim | Topbar `"Profile Settings"` leads to **Access Denied**! | Topbar `"Profile Settings"` leads to **Access Denied**! | Edit own Name/Email, Set/Reset branding, Sim password change | Platform branding & system config from Admin/Agent | `canView` strictly blocks non-`SUPER_ADMIN` | Broken UX from Topbar for Admin/Agent (`Access Denied`); global `demo_branding` affects Login & all tenants; password update not saved | Separate personal profile/password page accessible to all 3 roles; keep platform settings Super Admin-only (clarify per-tenant branding) |

---

### 18.4 Permission Rules Requiring Explicit Client Confirmation

1. **Agent Access Inside `Inbox / Connect` (`SimpleInbox.jsx`):**
   - Should Agents see **only Inbox conversations assigned to them** (plus optionally an unassigned queue), OR all company conversations?
   - Should the `Templates Library`, `Campaigns & Wizard`, and `Trigger Automations` management tabs — plus WhatsApp `Connect` / `Disconnect` buttons — be **hidden from Agents** and reserved exclusively for `Customer Admin` / `Super Admin`?
2. **Agent Access to Contacts & CSV Exports (`Contacts.jsx`, `SimpleLeads.jsx`, `Reports.jsx`):**
   - Can an **Agent** view all company contacts or strictly contacts tied to their assigned leads?
   - Should **CSV Export** on `Contacts`, `Leads`, and `Reports` be **disabled for Agents** (allowed only for `Customer Admin` and `Super Admin`) to prevent bulk customer data exfiltration?
3. **Unassigned Lead Editing & Triage Ownership (`SimpleLeads.jsx`, `AgentDashboard.jsx`):**
   - Should Agents first **Claim/Assign** an unassigned `"New"` lead to themselves before editing fields or updating stages, rather than editing unassigned pool records directly?
4. **Super Admin Access Boundary to Customer PII:**
   - May Super Admin freely browse/edit/export individual customers' private Leads, Contacts, Inbox chats, and External Software records from dropdown selectors, OR should Super Admin default to platform monitoring/billing and require an explicit audited `"Support Access / Impersonate Workspace"` action for customer PII?
5. **White-Label Branding Scope (`Settings.jsx`):**
   - Is White-Label Branding (logo, app name, colors) **platform-wide** (Super Admin owns it globally) OR **per-customer workspace** (each Customer Admin brands their own portal)?
6. **Personal Profile & Password Self-Service (`Topbar.jsx` -> `Settings.jsx`):**
   - Should Customer Admin and Agent have access to a personal **Profile & Change Password** view from the Topbar dropdown while System/Branding stays Super Admin-only?
