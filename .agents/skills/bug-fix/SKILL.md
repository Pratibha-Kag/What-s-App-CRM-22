---
name: bug-fix
description: >-
  Diagnose and fix verified bugs in WhatsApp CRM while preserving locked UI/layouts
  and enforcing tenant isolation. Use when resolving known issues or reported defects.
---

# Bug Fix Skill

## Steps
1. **Reproduce & Locate:** Check `docs/KNOWN_ISSUES.md` and `whatsappcrm-frontend/FRONTEND_QA_AUDIT.md`, then inspect the exact failing file and store action.
2. **Preserve Locked UI:** Keep existing JSX structure, Tailwind theme, and routes intact unless the bug is explicitly visual/layout-related.
3. **Enforce Tenant & Role Safety:** Verify `resolveScopedCustomerId(role, selectedAccount, explicitId, user)` and role checks (`SUPER_ADMIN`, `CUSTOMER_ADMIN`, `AGENT`) are applied.
4. **Apply Minimal Fix:** Edit only the affected component/store/endpoint without refactoring unrelated modules.
5. **Verify:** Run `npm run build` and test the reproduction path in Playwright across affected roles (`1440×900` and `375×812`).
