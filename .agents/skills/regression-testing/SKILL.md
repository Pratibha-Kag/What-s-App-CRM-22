---
name: regression-testing
description: >-
  Run end-to-end QA, RBAC, responsive overflow, and build verification across
  SUPER_ADMIN, CUSTOMER_ADMIN, and AGENT roles. Use after edits or before releases.
---

# Regression Testing Skill

## Steps
1. **Production Build:** Run `npm run build` in `whatsappcrm-frontend/` and confirm `exit code 0`.
2. **Backend Suite (when present):** Run unit + Supertest integration tests in `whatsappcrm-backend/`, specifically checking cross-tenant IDOR (`403`/`404`) and wallet hold/release math.
3. **Live Browser Check (Playwright):**
   - Test `/`, `/login`, and active routes across `SUPER_ADMIN`, `CUSTOMER_ADMIN`, and `AGENT`.
   - Verify `RoleRouteGuard` redirects on unauthorized role paths.
   - Check `1440×900` and `375×812` viewports for `0` console errors, `0` page errors, and `scrollWidth <= innerWidth`.
4. **Report:** Record exact commands, routes tested, and any failures without extrapolating.
