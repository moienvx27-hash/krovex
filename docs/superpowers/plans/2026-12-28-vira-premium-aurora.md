# VIRA Premium Aurora Landing Page Implementation Plan

> **For agentic workers:** Implement the plan task-by-task and verify each change before integration.

**Goal:** Give the VIRA landing page a premium futuristic visual treatment without changing its content or behavior.

**Architecture:** Add a focused CSS enhancement layer to the existing inline stylesheet in `index.html`. Preserve the existing markup, themes, and service scripts.

**Tech Stack:** HTML, CSS, existing vanilla JavaScript.

**Spec:** `docs/superpowers/specs/2026-12-28-vira-premium-aurora-design.md`

## Global Constraints
- Do not modify Supabase, forms, APIs, or email configuration.
- Do not modify `styles.css`, which belongs to the separate messenger app.
- Preserve RTL, all existing section IDs, forms, links, and theme options.
- No external dependencies or heavy images.
- Respect reduced motion.

## Review Focus
- Mobile viewport: hero and cards remain readable without horizontal overflow.
- Reduced-motion preference: ambient animation is disabled.
- Theme switching: burgundy, red-white, and marble-gold remain legible.
- Forms: existing IDs and script bindings remain unchanged.
- Keyboard navigation: focus-visible styles remain clear.

---

### Task 1: Add the visual enhancement layer

**Files:**
- Modify: `index.html`

- [ ] Add scoped CSS after existing theme rules and before `</style>`.
- [ ] Add layered body/hero lighting, subtle grid texture, glass-like cards, refined buttons, form surfaces, and section transitions.
- [ ] Add restrained ambient motion with a reduced-motion fallback.
- [ ] Add theme-aware overrides for the three existing themes.
- [ ] Keep all existing HTML, JavaScript, form identifiers, and external dependencies unchanged.

### Task 2: Verify preserved behavior

**Files:**
- Verify: `index.html`
- Verify unchanged: `theme.js`, `site.js`

- [ ] Confirm all existing section IDs and form IDs remain.
- [ ] Confirm all three theme values remain in the selector and stylesheet.
- [ ] Confirm no external assets, libraries, or network dependencies were added.
- [ ] Confirm CSS syntax/brace balance and mobile/reduced-motion rules.
- [ ] Review the final diff for accidental content or behavior changes.
