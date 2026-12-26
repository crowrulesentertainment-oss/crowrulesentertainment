# CrowRules Entertainment Brand Standard

## Canonical identity asset

The official company-wide favicon is maintained in this repository:

- Source file: `/favicon.svg`
- GitHub Pages URL: `https://crowrulesentertainment-oss.github.io/crowrulesentertainment/favicon.svg`

Use this exact HTML in every public-facing site and division:

```html
<link rel="icon" type="image/svg+xml" href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/favicon.svg">
```

Keep each division's own wordmark, hero artwork, colors, and product identity. The shared favicon is the common corporate identifier; it does not replace division-specific branding.

## Implementation rules

1. Add the favicon link directly in each HTML document's `<head>`. Do not rely only on JavaScript to inject it.
2. Preserve existing Apple touch icons and installable-app icons unless a separate app-branding decision is made.
3. Do not duplicate or edit the canonical SVG in individual division repositories.
4. Keep titles, descriptions, canonical URLs, social preview images, and accessibility text specific to each site.
5. Test the deployed favicon URL and representative desktop/mobile pages after publishing.
6. When the canonical favicon changes, update the single source file here; all sites using the URL will receive the updated asset after caches expire.

## Rollout status

The root `index.html` entry page has been updated to the canonical favicon in these repositories:

- crowrulesentertainment
- crowrulestv
- podcasting
- backdecklive
- records
- spectrum
- studios
- dreamscapes
- memorials
- sports
- members
- crowspace
- yearbooks
- bonded-in-mystery
- tacoma
- studentpodcast

Tacoma Nights has its own previously applied multi-page favicon update and should be aligned to this canonical URL in a subsequent sitewide pass. The `productions` repository was found empty and has no deployable HTML page to update.

This is a staged rollout, not a claim that every nested page in every repository has already been audited.
