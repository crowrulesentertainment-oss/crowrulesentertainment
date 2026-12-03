# CrowRules Entertainment — 2027 Corporate Website

**One company. One universe.**

A new multi-page corporate website foundation built on the `crowrules-entertainment-2027` branch. The design direction is cinematic and photorealistic, with Pacific Northwest landscapes, a raven-inspired identity, midnight black, crimson, ivory and muted gold.

## Preview locally

This is a static HTML/CSS/JavaScript site. Open `index.html` directly, or run a local static server from the repository root:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Current pages

- `index.html` — cinematic corporate homepage
- `about.html` — company story and principles
- `universe.html` — connected brands and divisions
- `productions.html` — original productions overview
- `careers.html` — collaboration and opportunities
- `contact.html` — corporate contact information
- `newsroom.html` — official company newsroom and editorial categories
- `podcasting.html`, `television.html`, `tacoma-nights.html`, `back-deck-live.html`, `documentaries.html` — dedicated division and production pages

The homepage and universe directory also link to planned division pages that will be added in subsequent milestones.

## Shared assets

- `assets/css/site.css` — design tokens, responsive layouts, page styles and motion
- `assets/js/site.js` — mobile navigation, mega-menu, scroll progress, reveal effects and dynamic copyright year
- `assets/img/crowrules-monogram.svg` — clean typographic CR monogram; no illustrated bird mark is used in the website identity
- `assets/img/crowrules-wordmark.svg` — horizontal silver/crimson corporate wordmark
- `assets/css/image-system.css` — centralized real-raven photography assignments for page heroes
- `assets/img/README.md` — image provenance, sizing and official raven photography requirements

## Design principles

- Responsive desktop, tablet and mobile layouts
- Semantic HTML and accessible navigation controls
- Reduced-motion support
- Shared header, footer, typography and component language
- No framework or build step required
- No Supabase credentials or privileged keys in public assets

## Image credits and production note

The corporate image system now uses real Common Raven (Corvus corax) photographs sourced from Wikimedia Commons, with page-specific photographic assignments. See assets/img/README.md for creator, source and license details. These are genuine wildlife photographs, not illustrations or AI-generated bird artwork. They are interim licensed photographs and are not represented as CrowRules-owned photography. The CrowRules originals CR-HERO-001 and CR-RAV-001 remain pending; replace the interim images when those approved originals are supplied. Remote scenery images require an internet connection.

## Phase 2.1 — Official Raven Photography & Brand Asset Integration

- Replaced the illustrated raven symbol with a clean typographic CR monogram and retained the silver/crimson corporate wordmark
- Added a reusable horizontal `CROWRULES / ENTERTAINMENT` SVG wordmark
- Applied the new crest and wordmark to all corporate page headers and footers
- Added a centralized real-raven photo system with three genuine wildlife photographs assigned across corporate divisions
- Added an asset register covering provenance, formats, sizing and photo placement
- Interim real-raven photography is in place; official CrowRules originals CR-HERO-001 and CR-RAV-001 remain outstanding

## Phase 2.2 — Real Raven Photography Rollout & Attribution

- Replaced the previous Unsplash hero backgrounds with three verified real Common Raven photographs from Wikimedia Commons
- Assigned page-specific raven photo tokens across all 12 corporate pages
- Switched image delivery to Wikimedia Commons Special:FilePath redirects at responsive widths
- Added visible photographer and license credits to every page
- Documented the source and license for each photograph in assets/img/README.md
- Corrected the homepage hero accessibility description to identify a real wild raven
- Official CrowRules originals CR-HERO-001 and CR-RAV-001 remain the preferred future replacements; current images are licensed interim photography

## Phase 2 — Premium Cinematic Experience

- Silver/crimson typographic brand treatment and cinematic experience
- Short homepage opening sequence with reduced-motion bypass
- Animated raven-mark glide and cinematic scroll/reveal effects
- Shared multi-column mega-navigation with mobile expansion
- Division-specific scenic hero photography and production showcase styling
- Corporate newsroom landing page with company, platform and production categories

The former illustrated SVG raven crest has been removed from the live page references. The current identity is typographic, with real raven photographs used in page imagery.

## Deployment safety

This work belongs on `crowrules-entertainment-2027`. Do not merge into `main` or change the live GitHub Pages source until review, link checks, responsive testing, accessibility checks and deployment verification are complete.
