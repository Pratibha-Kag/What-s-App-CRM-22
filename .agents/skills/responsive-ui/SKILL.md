---
name: responsive-ui
description: >-
  Audit and polish responsive UI behavior across mobile, tablet, and desktop viewports
  without altering business logic or data. Use when fixing overflow, modal clipping, or card alignment.
---

# Responsive UI Skill

## Steps
1. **Scope Strictly:** Modify only the target component/modal/card styles; do not alter store logic, APIs, or unrelated pages.
2. **Preserve Theme:** Keep existing glassmorphism/dark theme tokens, colors, icons, and data intact.
3. **Check Critical Viewports:** Verify `320px`, `375px`, `390px`, `768px`, `1024px`, and `1440px` widths for zero horizontal overflow (`scrollWidth <= innerWidth`), zero clipping, and readable text wrapping.
4. **Check Interaction States:** Verify hover, focus, active, and touch states (avoid sticky dark/black hover states on touchscreens).
5. **Verify:** Run `npm run build` and inspect live Playwright snapshots/measurements after final edits.
