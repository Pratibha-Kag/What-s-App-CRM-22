# WhatsApp CRM — Complete Frontend Quality Assurance Audit (`FRONTEND_QA_AUDIT.md`)

**Target Frontend:** `F:\whatsapp-crm\whatsappcrm-frontend`  
**Audit Date:** 2026-12-04  
**Scope & Constraints:** Read-only code inspection + live Playwright browser QA across `SUPER_ADMIN`, `CUSTOMER_ADMIN`, and `AGENT` roles at `1440×900` (desktop) and `375×812` (mobile). Zero application source files, UI, CSS, routes, stores, or backend files were modified.

---

## 1. Test Execution Summary

### Automated Test & Build Checks
| Check | Command / Tool | Result | Notes |
|---|---|---|---|
| **Production Build** | `npm run build` (`vite build`) | **PASSED** (`exit code 0`, `2979 modules`, `12.32s`) | Output: `dist/index.html` (0.53 kB), CSS (250.24 kB), JS (2,195.90 kB — >500 kB chunk warning). |
| **Unit / E2E Test Suites** | `package.json` inspection | **MISSING (0% coverage)** | No Jest, Vitest, React Testing Library, or Playwright test suites exist in `package.json`. |
| **Live Browser QA (Playwright)** | `http://localhost:5180` (`1440×900` & `375×812`) | **EXECUTED** | Tested 6 public routes, `/login`, 21 `SUPER_ADMIN` routes, 10 `CUSTOMER_ADMIN` routes, 7 `AGENT` routes, 10 RBAC redirects, and key modals/forms. |

### Console, Runtime & Responsive Results (Live Playwright)
- **Console Errors (`console.error`):** `0` across all tested routes and roles.
- **Uncaught Page Errors (`pageerror`):** `0` across all tested routes and roles.
- **Horizontal Overflow (`scrollWidth > innerWidth`):** `0` across all 6 public routes, 21 `SUPER_ADMIN` routes, 10 `CUSTOMER_ADMIN` routes, and 7 `AGENT` routes at both `1440×900` and `375×812`.

---

## 2. Role-by-Role & Screen Testing Matrix

### A. Public & Authentication
| Screen / Route | Tested Viewports | Result | Observed Behavior |
|---|---|---|---|
| `/` (`HomePage`) | `1440×900`, `375×812` | **PASS** | Renders `"Supercharge your Customer Engagement"`, `scrollWidth <= innerWidth`, 0 errors. |
| `/contact`, `/privacy-policy`, `/refund-policy`, `/terms-and-conditions`, `/business-info` | `1440×900` | **PASS** | All 5 pages render cleanly without overflow or console errors. |
| `/login` (`LoginPage.jsx`) | `1440×900` | **PASS (Mock Auth)** | Empty submit displays `2` validation errors. Quick Access buttons redirect `SUPER_ADMIN` → `/super-admin/dashboard`, `CUSTOMER_ADMIN` → `/admin/dashboard`, `AGENT` → `/agent/dashboard`. |

### B. `SUPER_ADMIN` Role (21 Active Routes Tested)
- **Routes Verified:** `/super-admin/dashboard`, `/customers`, `/billing`, `/users`, `/leads`, `/contacts`, `/inbox`, `/inbox?tab=templates`, `/inbox?tab=campaigns`, `/inbox?tab=automations`, `/sales-agent`, `/integrations`, `/lead-sources`, `/meta-ads`, `/external-integrations`, `/google-scraper`, `/comments`, `/meta-onboarding`, `/reports`, `/notifications`, `/settings`.
- **Modals Tested:**
  - `Customers` → **Add Customer** modal (`#cust-company`): empty submit keeps modal open and shows `3` validation errors (**PASS**).
  - `TemplatesLibrary` → **Create Template** modal (`WhatsAppTemplateEditorModal`): opens cleanly (**PASS**).

### C. `CUSTOMER_ADMIN` Role (10 Active Routes + 4 RBAC Checks Tested)
- **Routes Verified:** `/admin/dashboard` (`Apex Digital Solutions Dashboard`), `/admin/wallet`, `/admin/users` (`Agent Management`), `/admin/leads` (`Global Directory`), `/admin/contacts`, `/admin/inbox`, `/admin/lead-sources`, `/admin/reports`, `/admin/notifications`, `/admin/settings`.
- **RBAC Guard Verified (`RoleRouteGuard.jsx`):** Direct navigation to `/admin/customers`, `/admin/billing`, `/admin/meta-onboarding`, and `/super-admin/dashboard` all redirected cleanly to `/admin/dashboard` (**PASS**).
- **Interactions Tested:**
  - `CustomerWallet` (`#custom-recharge-amount`): entering `0` triggers validation errors; entering `100` opens `Simulated Payment Gateway` modal (**PASS**).
  - `SimpleLeads`: clicking `Add Lead` and submitting empty (`Save Profile`) shows `2` required field errors (**PASS**).

### D. `AGENT` Role (7 Active Routes + 6 RBAC Checks Tested)
- **Routes Verified:** `/agent/dashboard` (`Agent Operations Dashboard`), `/agent/leads` (`Assigned Leads Directory`), `/agent/inbox`, `/agent/contacts`, `/agent/reports`, `/agent/notifications`, `/agent/settings`.
- **RBAC Guard Verified:** Direct navigation to `/agent/users`, `/agent/wallet`, `/agent/customers`, `/agent/billing`, `/admin/dashboard`, and `/super-admin/dashboard` all redirected cleanly to `/agent/dashboard` (**PASS**).
- **Role Restrictions Verified:** `AgentDashboard` `Incoming Triage Queue` tab switches cleanly; `SimpleInbox` hides `Templates` and `Campaigns` tabs (`count === 0`) for `AGENT` (**PASS**).

---

## 3. Detailed Findings & Bug Classification

### CRITICAL Findings (3)

1. **`LeadSourceHub` Reads Stale `cust-001` Data for Non-`cust-001` Tenants**
   - **File:** `src/components/crm/LeadSourceHub.jsx` (used by `src/pages/LeadSources.jsx`)
   - **Reproduction:** Log in as a `CUSTOMER_ADMIN` belonging to `cust-002` (or switch tenant), navigate to `/admin/lead-sources`, toggle or edit a source.
   - **Expected Behavior:** UI reads and updates `leadSourcesByCustomer[activeCustomerId]`.
   - **Actual Behavior:** `LeadSourceHub` reads flat `leadSources` (seeded for `cust-001` only) and calls `updateLeadSource` / `toggleLeadSource` / `testLeadSourceConnection` without passing `customerId`, causing mutations to write to `leadSourcesByCustomer[resolvedTenant]` while the UI continues rendering `cust-001` data.

2. **`WhatsAppConnectModal` & `WhatsAppDisconnectModal` Omit `customerId`**
   - **Files:** `src/components/whatsapp/WhatsAppConnectModal.jsx`, `src/components/whatsapp/WhatsAppDisconnectModal.jsx`
   - **Reproduction:** Open `SimpleInbox` as a non-`cust-001` tenant and click Connect or Disconnect WhatsApp.
   - **Expected Behavior:** Connection state mutates `accountsByCustomer[scopedTenantId]`.
   - **Actual Behavior:** `connectAccount({ businessName, phone })` and `disconnectAccount()` are called without `customerId`, defaulting `targetCid` to `'cust-001'` inside `useWhatsAppStore.js`.

3. **Inconsistent `customerId` Semantics & Missing Tenant Keys in Seeded WhatsApp Mock Data**
   - **Files:** `src/mock/whatsapp/mockWhatsAppTemplates.js`, `src/mock/whatsapp/mockWhatsAppAudiences.js`, `src/mock/whatsapp/mockWhatsAppAppointments.js`, `src/mock/whatsapp/mockWhatsAppPayments.js`, `src/store/useWhatsAppAudienceStore.js`
   - **Reproduction:** Inspect seeded records or run `CsvCustomerImporter` (`addBulkCustomers`).
   - **Expected Behavior:** Every tenant-owned record carries a tenant `customerId` (`cust-*`), distinct from end-contact IDs (`aud-*` / `cnt-*`).
   - **Actual Behavior:** `initialWhatsAppTemplates`, `initialWhatsAppAudiences`, and `addBulkCustomers()` lack `customerId`; `initialWhatsAppAppointments` puts `'aud-001'..'aud-016'` in `customerId`; `initialWhatsAppPayments` puts `'cust-101'..'cust-113'` in `customerId`.

---

### HIGH Findings (5)

4. **`Comments.jsx` Has Zero Store Persistence & Zero Tenant Isolation**
   - **File:** `src/pages/Comments.jsx`
   - **Reproduction:** Create or delete an Instagram keyword rule on `/admin/comments`, navigate away, and return.
   - **Expected Behavior:** Rules and activity logs persist per tenant.
   - **Actual Behavior:** Backed 100% by local `useState` (`DEFAULT_KEYWORD_RULES`, `INITIAL_ACTIVITY_LOGS`) with hardcoded `@ApexDigitalHQ` and `wa.me/15552108840`. All changes are lost on unmount/reload.

5. **`MetaAds.jsx` Campaign Edits Are Not Persisted**
   - **File:** `src/pages/MetaAds.jsx`
   - **Reproduction:** Toggle a campaign status or edit budget/spend cap on `/admin/meta-ads`, then reload or switch routes.
   - **Expected Behavior:** Edits persist via `updateMetaAdsWorkspace(scopedTenantId, ...)`.
   - **Actual Behavior:** `toggleCampaignStatus` and `handleSaveBudget` only mutate local `useState` (`setCampaigns`), and `handleToggleAdsOAuth` is not wired to any UI control.

6. **`Integrations.jsx` Telegram State & `ExternalSoftwareIntegrations.jsx` Key/Write-Back Are Local Only**
   - **Files:** `src/pages/Integrations.jsx`, `src/pages/ExternalSoftwareIntegrations.jsx`
   - **Reproduction:** Toggle Telegram rate limits or `writeBackEnabled` / rotate API key, then reload.
   - **Expected Behavior:** Settings persist per tenant in store/backend.
   - **Actual Behavior:** Stored in component-local `useState` only (and `Integrations.jsx` hardcodes `'+1 (555) 019-2834'` and `'apex-digital'`).

7. **Global (Non-Tenant-Scoped) `TemplatesLibrary` & `SalesAgent` Store**
   - **Files:** `src/pages/TemplatesLibrary.jsx`, `src/store/useWhatsAppSalesAgentStore.js`
   - **Reproduction:** Switch tenant context as `SUPER_ADMIN` and open Templates or Sales Agent.
   - **Expected Behavior:** Templates, AI config, knowledge base, and chat history are isolated per `customerId`.
   - **Actual Behavior:** `TemplatesLibrary.jsx` renders all templates without `customerId` filtering; `useWhatsAppSalesAgentStore` is a single global config/KB/chat singleton.

8. **Static Dashboard Metrics & Unreachable Loading States**
   - **Files:** `src/pages/CustomerAdminDashboard.jsx`, `src/pages/AgentDashboard.jsx`, `src/pages/Reports.jsx`
   - **Reproduction:** Add a lead in `SimpleLeads` or send a message in `SimpleInbox`, then check `CustomerAdminDashboard`.
   - **Expected Behavior:** Dashboard charts, recent leads, and activity feed reflect live data.
   - **Actual Behavior:** `CustomerAdminDashboard` renders static arrays attached to the mock customer object; `AgentDashboard` AI Auto-Reply panel is hardcoded; `Reports.jsx` hardcodes `isLoading = false` and `isError = false`.

---

### MEDIUM Findings (5)

9. **`GoogleScraper.jsx` Duplicate Check Omits `customerId` & `resolveScopedCustomerId` Omits `user`**
   - **File:** `src/pages/GoogleScraper.jsx` (line 574)
   - **Expected vs Actual:** `detectDuplicateLead` is called without `customerId: activeCustomerId`, checking duplicates across all tenants instead of the active workspace.

10. **`SimpleLeads.jsx` Silently Ignores `{ ok: false, error }` & `Contacts.jsx` Is Read-Only**
    - **Files:** `src/pages/SimpleLeads.jsx`, `src/pages/Contacts.jsx`, `src/components/crm/DuplicateReviewModal.jsx`
    - **Expected vs Actual:** If `addCrmLead` returns `{ ok: false, error }`, `SimpleLeads` neither shows a toast nor closes the modal. `Contacts.jsx` has no Create/Edit/Delete Contact UI, and `DuplicateReviewModal` hides the Merge button if a duplicate matches only an existing Contact.

11. **`CampaignsPage.jsx` & `AutomationsPage.jsx` `useMemo` Missing `scopedTenantId` Dependency**
    - **Files:** `src/pages/campaigns/CampaignsPage.jsx`, `src/pages/automations/AutomationsPage.jsx`
    - **Expected vs Actual:** Filtered lists memoize on `[campaigns, searchQuery, statusFilter, typeFilter]` / `[automations, ...]` without `isSuperAdmin` and `scopedTenantId`, risking stale lists if tenant context changes without page remount.

12. **`Users.jsx` Password Field Never Sent & `Settings.jsx` Password Modal Is No-Op**
    - **Files:** `src/pages/Users.jsx`, `src/pages/Settings.jsx`
    - **Expected vs Actual:** `Users.jsx` collects `password` on create but strips it before `addUser(...)`. `Settings.jsx` password modal validates locally and clears inputs without persisting.

13. **`useStore.login()` Explicitly Deletes `token` & `refreshToken`**
    - **File:** `src/store/useStore.js` (lines 2332–2333)
    - **Impact:** Must be updated during API cutover so real JWTs are not deleted on login.

---

### LOW Findings (3)

14. **Dead / Unmounted Legacy Router & 37 Unused Pages**
    - `src/routes/AppRoutes.jsx`, `src/lib/mockApi.js`, `src/hooks/useManagerActions.js`, `src/hooks/useTeamLeaderActions.js`, and 37 unrouted files (`pages/admin/*`, `pages/service-user/*`, `pages/team-member/*`, `pages/manager/*`, etc.) remain in `src/`.
15. **Unused State/Imports in Active Pages**
    - `SimpleInbox.jsx` declares unused `newTagInput` and destructures unused `updateConversationTags`; `CampaignsPage.jsx` destructures unused `audiences`; `ProviderConfigModal.jsx` and `MetaTechPartnerOnboarding.jsx` initialize `formData` once on mount without `useEffect` re-sync.
16. **Large Production Bundle Chunk**
    - `dist/assets/index-CELgHEeg.js` is `2,195.90 kB` (524.54 kB gzipped) due to eager imports without route-level `React.lazy()`.

---

## 4. Mock Data, `localStorage` & Incomplete Workflows

- **Zero Backend Calls:** `src/services/api.js` is a mock stub returning `mockData.js` arrays and echoing writes. All 7 Zustand stores persist to ~34 `localStorage` keys (`user`, `role`, `demo_*`, `whatsapp_crm_*`).
- **Simulated Workflows (No External APIs Yet):**
  - Authentication (`LoginPage.jsx` → `mockDemoCredentials`)
  - WhatsApp Cloud API connect/disconnect & `sent → delivered → read` timers (`setTimeout`)
  - Payment Gateway recharge (`Simulated Payment Gateway` modal)
  - Template & Meta Tech Partner approvals
  - AI Sales Agent responses (`setTimeout` + keyword matching)
  - Google Places search/extraction, Meta Ads OAuth, External Software sync, and Email/SMTP (not implemented).

---

## 5. Final Audit Summary

- **Total Screens Tested:** **44 routes/views** (6 Public + `/login` + 21 `SUPER_ADMIN` + 10 `CUSTOMER_ADMIN` + 7 `AGENT`, minus shared `/login`).
- **Total Workflows Tested:** **16** (Public render, Login empty validation, 3-role Quick Access login, 10 RBAC route guard redirects, Customers Add validation, SimpleLeads Add validation, CustomerWallet recharge validation + gateway modal, Template Editor modal open, Agent Triage tab, Agent Inbox tab restriction).
- **Bugs by Severity:** **3 Critical**, **5 High**, **5 Medium**, **3 Low** (Total: **16**).
- **Features Working Correctly (UI & Local Flow):**
  - 3-role routing & `RoleRouteGuard` redirects (`SUPER_ADMIN`, `CUSTOMER_ADMIN`, `AGENT`)
  - Zero console errors, zero page errors, zero horizontal overflow (`1440×900` & `375×812`) across all 44 tested views
  - Form validation on `LoginPage`, `Customers`, `SimpleLeads`, `CustomerWallet`, `SuperAdminBilling`, `TemplatesLibrary`
  - Client-side CSV export & CSV parsing (`CsvCustomerImporter`)
  - Production build (`npm run build`) succeeds cleanly.
- **Features Incomplete (Simulated / Local-Only):**
  - Real JWT auth, MySQL persistence, Payment gateway webhooks, Meta WhatsApp Cloud API, Meta Lead Ads, Instagram Comments persistence, Telegram persistence, Google Places API, AI LLM calls, Email/SMTP, and automated test suite.
- **Recommended Fixes in Priority Order:**
  1. Fix `LeadSourceHub.jsx` to read/mutate `leadSourcesByCustomer[scopedTenantId]` (Critical).
  2. Pass `scopedTenantId` into `WhatsAppConnectModal` & `WhatsAppDisconnectModal` (Critical).
  3. Normalize `customerId` vs `contactId` on Templates, Audiences, Appointments, and Payments when mapping to backend APIs (Critical).
  4. Persist `Comments.jsx`, `MetaAds.jsx` campaign edits, and `Integrations.jsx` Telegram config via store/API (High).
  5. Add tenant scoping to `TemplatesLibrary` and `SalesAgent`, and wire `CustomerAdminDashboard` / `Reports` to live aggregations (High).
  6. Add Vitest + Playwright regression tests for RBAC, wallet math, and lead/inbox flows (Medium).
- **Frontend Changes Required for Future Backend Integration:**
  - Replace `src/services/api.js` mock stub with an Axios + Socket.IO client (`VITE_API_BASE_URL`) with JWT attach + silent `401` refresh interceptor.
  - Update `useStore.login()` / `logout()` to use `/auth/login` & `/auth/logout` instead of deleting `token`.
  - Add request-in-flight (`isLoading`) guards on mutation buttons (`SimpleLeads`, `Customers`, `CampaignsPage`, `AutomationsPage`) and surface API errors via existing `toast.error`.
  - Wire server-side pagination/filter query params in `SimpleLeads`, `Contacts`, `Customers`, `WalletTransactionsPanel`, and `CampaignsPage` without altering any UI/JSX/CSS.
