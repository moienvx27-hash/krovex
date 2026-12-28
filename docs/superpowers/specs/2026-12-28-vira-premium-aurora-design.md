# VIRA Premium Aurora Visual Design

## Intent
Refresh the existing VIRA public landing page with a polished, premium, futuristic visual system that communicates a digital-product brand while remaining readable and fast on phones.

## Goals
- Give the page a distinctive layered night-sky/aurora atmosphere using CSS gradients, fine texture, and restrained glow.
- Improve visual depth and hierarchy across navigation, hero, preview mockup, cards, forms, CTA panels, and footer.
- Keep Persian RTL layout, existing content, existing section anchors, theme selector, forms, and service integrations working.
- Keep motion subtle and respect reduced-motion preferences.

## Non-goals
- No product feature or backend changes.
- No changes to Supabase, forms' request payloads, or email configuration.
- No new third-party dependencies, remote fonts, or heavy background images.
- No change to public hosting or domain.

## Constraints
- The landing page styles are embedded in `index.html`; `styles.css` belongs to the separate messenger app and must not be used for this landing-page redesign.
- Preserve the three existing themes (burgundy, red-white, marble-gold) and their theme switching.
- Keep all existing IDs, links, forms, and semantic content.
- Mobile-first and accessible contrast; honor `prefers-reduced-motion`.

## Approaches
1. Replace the whole page and content: rejected because it risks existing forms, semantics, and integrations.
2. Add a focused CSS enhancement layer to the current landing page: selected because it preserves behavior and allows visual refinement with minimal risk.
3. Add external background imagery and animation libraries: rejected because of loading cost, network dependence, and unnecessary complexity.

## Design
Use a premium midnight base with layered violet/cyan/blue radial lighting, subtle grid/noise-like CSS texture, glass surfaces, crisp borders, restrained glow, improved section spacing, and carefully limited motion. Theme-specific overrides preserve each theme's identity while keeping a shared component language.

## Verification
- Check HTML structure and existing IDs/links/forms remain present.
- Check CSS braces and selectors; ensure no new external assets/dependencies.
- Verify theme.js remains unchanged and all three theme values remain supported.
- Inspect GitHub Actions deployment workflow after merge; public browser reachability remains a separate check.
