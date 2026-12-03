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

The homepage and universe directory also link to planned division pages that will be added in subsequent milestones.

## Shared assets

- `assets/css/site.css` — design tokens, responsive layouts, page styles and motion
- `assets/js/site.js` — mobile navigation, scroll progress, reveal effects and dynamic copyright year

## Design principles

- Responsive desktop, tablet and mobile layouts
- Semantic HTML and accessible navigation controls
- Reduced-motion support
- Shared header, footer, typography and component language
- No framework or build step required
- No Supabase credentials or privileged keys in public assets

## Image credits and production note

The current visual prototype references remote Unsplash image URLs for landscape and production photography. Replace or approve all imagery for production, maintain an image-credit record where required, and add a curated set of real raven photographs from the official CrowRules image collection. Remote images require an internet connection.

## Deployment safety

This work belongs on `crowrules-entertainment-2027`. Do not merge into `main` or change the live GitHub Pages source until review, link checks, responsive testing, accessibility checks and deployment verification are complete.
