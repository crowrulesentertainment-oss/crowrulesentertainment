# CrowRules Entertainment Brand Standard

## Canonical identity asset

The official company-wide favicon is maintained in this repository:

- Source file: `/favicon.svg`
- GitHub Pages URL: `https://crowrulesentertainment-oss.github.io/crowrulesentertainment/favicon.svg`

Use this exact HTML in every public-facing HTML document:

```html
<link rel="icon" type="image/svg+xml" href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/favicon.svg">
```

Keep each division's own wordmark, hero artwork, colors, app icons, and product identity. The shared favicon is the common corporate identifier; it does not replace division-specific branding.

## Rollout completed

A recursive GitHub Actions brand-sync workflow was installed in 17 active repositories. Its first run audited 664 HTML files and committed favicon changes to 632 HTML files. The remaining 32 files did not produce changes in the sync commits; these include pages that were already compliant and verification-only HTML files without a document head, which the workflow deliberately leaves untouched.

Repositories included:

- `crowrulesentertainment`
- `tacomanights`
- `crowrulestv`
- `podcasting`
- `backdecklive`
- `records`
- `spectrum`
- `studios`
- `dreamscapes`
- `memorials`
- `sports`
- `members`
- `crowspace`
- `yearbooks`
- `bonded-in-mystery`
- `tacoma`
- `studentpodcast`

The `productions` repository was found empty and has no HTML pages to update. The `riehle` family/personal project was intentionally excluded from this corporate rollout.

## Reusable update process

Each participating repository contains:

`.github/workflows/crowrules-brand-sync.yml`

The workflow:
1. Recursively scans repository HTML pages.
2. Replaces existing favicon links with the canonical SVG reference, or adds one inside the document head if missing.
3. Preserves Apple touch icons, web manifests, page titles, descriptions, social metadata, and division-specific visual identity.
4. Commits only changed HTML files.

To run a future audit manually:
1. Open the repository on GitHub.
2. Select **Actions**.
3. Open **CrowRules Universal Brand Sync**.
4. Select **Run workflow** on the default branch.

The workflow also runs when its own workflow file is updated. It does not automatically run across all repositories when the canonical SVG itself changes; run the workflow in each participating repository after a future brand-asset update.

## Implementation rules

- Put favicon references directly in each HTML document's `<head>`; do not rely only on JavaScript injection.
- Preserve Apple touch icons and installable-app icons unless a separate app-branding decision is made.
- Do not duplicate or edit the canonical SVG in individual division repositories.
- Keep titles, descriptions, canonical URLs, social preview images, and accessibility text specific to each site.
- Test deployed pages after publishing and allow browser/GitHub Pages caches to refresh.
