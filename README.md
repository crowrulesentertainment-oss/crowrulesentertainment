# CrowRules Entertainment — 2027 Corporate Website

**One company. One universe.**

A multi-page corporate website built on the `crowrules-entertainment-2027` branch. The design direction is cinematic and photorealistic, with Pacific Northwest atmosphere, real Common Raven wildlife photography, midnight black, crimson, ivory and muted gold.

## Preview locally

This is a static HTML/CSS/JavaScript site. Open `index.html` directly, or run a local static server from the repository root:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Current pages

- `index.html` — cinematic corporate homepage
- `raven-gallery.html` — dedicated real-raven photography gallery
- `about.html` — company story and principles
- `universe.html` — connected brands and divisions
- `productions.html` — original productions overview
- `careers.html` — collaboration and opportunities
- `contact.html` — corporate contact information
- `newsroom.html` — official company newsroom and editorial categories
- `podcasting.html`, `television.html`, `tacoma-nights.html`, `back-deck-live.html`, `documentaries.html` — dedicated division and production pages

## Shared assets

- `assets/css/site.css` — design tokens, responsive layouts, page styles and motion
- `assets/css/image-system.css` — centralized real-raven photography assignments
- `assets/css/raven-gallery.css` — dedicated gallery and cinematic photo presentation
- `assets/js/site.js` — mobile navigation, mega-menu, scroll progress, reveal effects and dynamic copyright year
- `assets/img/crowrules-monogram.svg` — typographic CR monogram; no illustrated bird mark is used
- `assets/img/crowrules-wordmark.svg` — horizontal silver/crimson corporate wordmark
- `assets/img/README.md` — image provenance, sizing and licensing record

## Image principles

Only genuine wildlife photography is used to depict ravens. No cartoon birds, illustrated raven mascots, AI bird artwork or animated bird characters. The interim photographs are licensed from Wikimedia Commons and are not represented as CrowRules-owned images. Their creators, source pages and licenses are credited on the website and in `assets/img/README.md`. Official CrowRules originals CR-HERO-001 and CR-RAV-001 remain the preferred replacements once supplied.

## Phase 2.3 — Cinematic Raven Hero Experiences & Photography Gallery

- Added a dedicated `raven-gallery.html` experience with a cinematic photographic hero and three credited field photographs
- Added responsive gallery styling in `assets/css/raven-gallery.css`
- Added a direct Raven Gallery discovery link to the homepage footer
- Introduced restrained photographic drift and ambient lighting overlays; the raven subject itself is never animated
- Preserved photographer attribution and license links on each gallery card
- Added reduced-motion handling for the cinematic image treatment
- Kept all work on `crowrules-entertainment-2027`; `main` remains untouched

## Deployment safety

Do not merge into `main` or change the live GitHub Pages source until review, link checks, responsive testing, accessibility checks and deployment verification are complete.
