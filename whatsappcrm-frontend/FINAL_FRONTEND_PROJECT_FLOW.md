# Final Frontend Project Flow — Business Automation Platform

> **Scope:** Frontend-only interactive UI & simulated state layer (`f:\whatsapp-crm`). No backend APIs, database persistence, live Meta/Telegram webhooks, or real payment gateways are connected.

---

## 1. Active Role Architecture (3 Roles Only)

1. **Super Admin (`SUPER_ADMIN` -> `/super-admin/*`)**
   - Platform-level multi-tenant control: Customers & Software Reselling (`/customers`), Platform Wallet & Billing (`/billing`), Meta Tech Partner Onboarding (`/meta-onboarding`), White-Label Branding & Profile Settings (`/settings`), and global monitoring across workspaces.
2. **Customer Admin (`ADMIN` / `CUSTOMER_ADMIN` -> `/admin/*`)**
   - Strictly isolated to their own workspace (`selectedAccount.id`): Dashboard, Contacts, Leads, Unified Inbox (with Templates Library, Campaigns & Wizard, Trigger Automations), Integrations (WhatsApp Embedded Signup + Telegram Bot), AI Sales Agent, Meta & Google Ads, Lead Sources, Social Comments, External Software, Google Scraper, Workspace Wallet & Billing (`/wallet`), Performance Reports (`/reports`), Team Users (`/users`), Notifications (`/notifications`), and Personal Profile Settings (`/settings`).
3. **Agent (`AGENT` -> `/agent/*`)**
   - Strictly isolated to assigned leads, contacts, and conversations inside their workspace (`assigned_to === user.id`), plus unassigned Triage Queue claiming (`Claim Lead`).
   - **Blocked from:** Campaigns, Templates, Automations, Integrations, AI Sales Agent, Ads, Lead Sources, External Software, Scraper, Wallet/Billing, Users Management, Platform Branding, and bulk CRM/Report CSV exports.

---

## 2. End-to-End Business Flows

### Flow A: Public Website -> Lead Capture -> CRM -> Agent Assignment -> Inbox
1. Visitor submits inquiry on **ContactPage** (`/contact`), which creates a new lead (`source: 'Website'`, `stage: 'New'`, `consentStatus: 'Opted In'`) in `useAppStore.addCrmLead` for `cust-001`.
2. **Customer Admin** views the lead in **Leads** (`/admin/leads`), edits details / follow-up date, or assigns it to a workspace-scoped **Agent**.
3. **Agent** logs in -> sees assigned leads & unassigned triage queue in **Agent Dashboard** (`/agent/dashboard`) -> clicks **Claim** (if unassigned) or **Chat** -> `openOrCreateConversationForLead` opens that exact contact's thread in **Unified Inbox** (`/agent/inbox`).
4. In **SimpleInbox**, Agent/Admin sends messages (with 24h window timer, Emoji, Attachments, Quick Reply), logs persisted **Internal Notes**, toggles **AI Handover / Release to AI**, or toggles **STOP Opt-out**, which bidirectionally updates `useAppStore.updateLeadConsent` across Leads and Contacts.

### Flow B: Templates -> Campaigns -> Wallet Hold & Settlement
1. **Customer Admin** creates/approves templates in **Templates Library** (`/admin/inbox?tab=templates`); category edits flag recategorization.
2. In **Campaigns & Wizard** (`/admin/inbox?tab=campaigns`), Admin selects recipients (automatically excluding `Opted Out` contacts) and views cost computed from centralized `useAppStore.messagePricing` (`WL-4`).
3. Launching a WhatsApp campaign triggers `holdCustomerWalletBalance` (`WL-3`). If balance is insufficient, the campaign is automatically set to `Paused` and logs an alert notification. On completion, `releaseCustomerWalletHold` debits delivered messages and refunds unused hold back to `walletBalance`.

### Flow C: Automations & Recipes (F1)
1. **Trigger Automations** (`/admin/inbox?tab=automations`) includes all 5 prebuilt recipes (**Birthday**, **Appointment 24h/2h**, **Fee Due -7/-1/0/+3/+7**, **Contract Renewal 30/15/7/1**, **Custom & Festivals**), **Quiet Hours (9 PM–9 AM)** enforcement, **Visual Flow Builder (`WA-3`/`WA-6`)**, and duplicate-prevention keys (rescheduling resets `remindersSent` and uses date-stamped `occurrenceKey`).

### Flow D: Integrations, AI Agent, External Software & Lead Sources (F2–F8)
1. **Integrations** (`/admin/integrations`): WhatsApp Cloud API Embedded Signup (`useWhatsAppStore`) + Telegram Bot Token, scannable `QRCodeSVG` opt-in link, and rate-limit settings (`TG-1..TG-4`).
2. **Sales Agent** (`/admin/sales-agent`): `GPT-6.2 Sol` & `Kimi K3.1 Pro`, auto-failover toggle, Knowledge Base (FAQ/PDF/URL), monthly spend cap, live CRM/Appointment/Invoice tool traces, and `AI_Chat` wallet deduction.
3. **External Software** (`/admin/external-integrations`): Per-tenant API keys, connection tests, and sync logs.
4. **Google Scraper** (`/admin/google-scraper`): Google Places attribution (`LF-1..LF-4`), consent-gated CRM import, and bulk CSV export disabled pending client/legal sign-off.
5. **Reports** (`/admin/reports`): Live metrics computed from `leads`, `users`, `conversations`, and outgoing `messagesStore`, filtered by role, tenant, and date.
