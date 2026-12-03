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
- `assets/img/raven-mark.svg` — custom silver/crimson raven crest for the corporate identity

## Design principles

- Responsive desktop, tablet and mobile layouts
- Semantic HTML and accessible navigation controls
- Reduced-motion support
- Shared header, footer, typography and component language
- No framework or build step required
- No Supabase credentials or privileged keys in public assets

## Image credits and production note

The current visual prototype references remote Unsplash image URLs for landscape and production photography. Replace or approve all imagery for production and maintain an image-credit record where required. The custom raven crest is a vector brand mark; the official CR-HERO-001 / CR-RAV-001 photographic originals were not available as usable image files during this milestone, so the site still needs those approved originals added to `assets/img/` before launch. Remote images require an internet connection.

## Phase 2 — Premium Cinematic Experience

- Custom silver/crimson raven crest SVG and cinematic brand treatment
- Short homepage opening sequence with reduced-motion bypass
- Animated raven-mark glide and cinematic scroll/reveal effects
- Shared multi-column mega-navigation with mobile expansion
- Division-specific scenic hero photography and production showcase styling
- Corporate newsroom landing page with company, platform and production categories

The current SVG crest is a custom vector interpretation, not a photograph or a replacement for the official raven photography collection.

## Deployment safety

This work belongs on `crowrules-entertainment-2027`. Do not merge into `main` or change the live GitHub Pages source until review, link checks, responsive testing, accessibility checks and deployment verification are complete.
