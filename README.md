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
- `shop.html` — official CrowRules merchandise shop integrated with Fourthwall
- `shop-admin.html` — private, Supabase-authenticated shop campaign control room (not linked from public navigation)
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
- `assets/css/shop.css` — responsive Fourthwall shop landing page, merchandise showcase, seasonal campaign and homepage spotlight
- `assets/css/shop-admin.css` — private campaign administration interface
- `assets/css/shop-campaigns.css` — campaign product and collection feature shelves
- `assets/js/shop-admin.js` — authenticated campaign management, live catalog selection and preview
- `assets/js/shop-campaigns.js` — public rendering of published/scheduled campaigns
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

## Phase 2.4 — Official Shop Integration

- Added `shop.html` as the CrowRules corporate shop landing page
- Connected the navigation, mega-menu and homepage footer to the Shop page
- Linked the live Fourthwall store and its Browse All Products page
- Added collection entry points for Tacoma Nights, Pacific Northwest Mothers Worldwide, Talk Radio and CrowRules Entertainment
- Embedded the live Fourthwall all-products collection with a direct-store fallback for browsers or storefront settings that block embedding
- Product catalog, variants, pricing, payment, order processing and checkout remain managed by Fourthwall; no product data or payment credentials are copied into this static website
- Storefront URL: https://jonathan-riehle-shop.fourthwall.com/

## Deployment safety

Do not merge into `main` or change the live GitHub Pages source until review, link checks, responsive testing, accessibility checks and deployment verification are complete.


## Phase 2.5 — Shop Experience & Merchandise Showcase

- Added a featured merchandise shelf for three products currently listed by Fourthwall, with direct product links and checked listing prices
- Added a seasonal Winter 2026 campaign panel linking to the live catalog
- Added a dedicated merchandise spotlight to the corporate homepage
- Expanded responsive card layouts and retained reduced-motion support
- Corporate-site apparel and mug imagery is editorial photography, not a claim that these are exact product mockups; Fourthwall remains the source for actual product photos, variants, availability and checkout
- All changes remain on `crowrules-entertainment-2027`; `main` is untouched


## Phase 2.6 — Fourthwall live catalog synchronization

- Replaced the unsupported Fourthwall iframe with a custom storefront surface powered by the Storefront API
- Added reusable integration scripts: `assets/js/fourthwall-config.js` and `assets/js/fourthwall-store.js`
- Added dynamic product cards using live product names, photos, prices, variant options and availability state
- Added dynamic collection cards sourced from Fourthwall collection metadata
- Added a live merchandise preview shelf to the homepage
- Product and collection data are read from Fourthwall; customers follow product links and complete purchases through Fourthwall-hosted checkout
- Storefront API requests now pass through the existing Supabase Edge Function `fourthwall-storefront`; the Fourthwall token is read only from the server-side `FOURTHWALL_STOREFRONT_TOKEN` environment secret and is never shipped to browsers or committed to GitHub
- Seasonal campaign copy/art direction remains editorially managed on the corporate site; catalog details and availability are live
- All work remains on `crowrules-entertainment-2027`; `main` remains untouched

- To activate the proxy, add `FOURTHWALL_STOREFRONT_TOKEN` in Supabase Dashboard → Edge Functions → Secrets for project `cevylpnoexugwgygvtgu`; save the Storefront API token there. The existing Edge Function already supports product and collection reads and restricts browser origins to the CrowRules GitHub Pages origin.


## Phase 2.7 — Shop Administration & Merchandise Campaign Management

- Added a private Shop Control Room at `shop-admin.html`; it is intentionally omitted from public navigation and protected by Supabase Auth plus database-side administrator checks.
- Added the `public.cr_shop_campaigns` table with Row Level Security. Public visitors can read only campaigns that are published/scheduled and currently within their date window; only users recognized by the existing `private.cr_creator_is_admin(auth.uid())` authorization helper can create, edit or delete campaigns.
- Added campaign types for seasonal edits, spotlights, collection features and launches; draft/scheduled/published/archived states; start/end scheduling; homepage feature priority; hero copy/image; CTA; internal notes; and selected Fourthwall product and collection slugs.
- Added a campaign editor with live Fourthwall product/collection pickers, campaign library, preview, schedule validation and admin-only delete.
- Added public campaign rendering on the shop page and homepage. Selected product images, names and prices are re-fetched from the live Fourthwall proxy; product links and checkout remain on Fourthwall.
- Uses the existing CrowRules Supabase project and admin role model. The browser contains only a Supabase publishable key; no service-role key or Fourthwall secret is exposed.
- All changes remain on `crowrules-entertainment-2027`; `main` is untouched.
