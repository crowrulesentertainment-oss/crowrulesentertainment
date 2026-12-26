#!/usr/bin/env node
/**
 * CrowRules nested-page and asset audit.
 * Crawls same-site HTML pages under each GitHub Pages project path and checks
 * local CSS, JS, image, font, media, iframe, manifest and other referenced assets.
 * It does not submit forms, authenticate, or mutate production data.
 */
const sites = [
  ["CrowRules Entertainment","https://crowrulesentertainment-oss.github.io/crowrulesentertainment/"],
  ["Tacoma Nights","https://crowrulesentertainment-oss.github.io/tacomanights/"],
  ["CrowRules TV","https://crowrulesentertainment-oss.github.io/crowrulestv/"],
  ["CrowRules Podcasting","https://crowrulesentertainment-oss.github.io/podcasting/"],
  ["Back Deck Live","https://crowrulesentertainment-oss.github.io/backdecklive/"],
  ["CrowRules Records","https://crowrulesentertainment-oss.github.io/records/"],
  ["Golden Crow Awards","https://crowrulesentertainment-oss.github.io/spectrum/"],
  ["CrowRules Studios","https://crowrulesentertainment-oss.github.io/studios/"],
  ["CrowRules Dreamscapes","https://crowrulesentertainment-oss.github.io/dreamscapes/"],
  ["CrowRules Memorials","https://crowrulesentertainment-oss.github.io/memorials/"],
  ["CrowRules Sports","https://crowrulesentertainment-oss.github.io/sports/"],
  ["CrowRules Members","https://crowrulesentertainment-oss.github.io/members/"],
  ["CrowSpace","https://crowrulesentertainment-oss.github.io/crowspace/"],
  ["CrowRules Yearbooks","https://crowrulesentertainment-oss.github.io/yearbooks/"],
  ["Bonded in Mystery","https://crowrulesentertainment-oss.github.io/bonded-in-mystery/"],
  ["Tacoma Community Hub","https://crowrulesentertainment-oss.github.io/tacoma/"],
  ["Student Podcast","https://crowrulesentertainment-oss.github.io/studentpodcast/"]
];

const criticalPages = {
  "CrowRules Entertainment": ["admin.html","admin/","corporate-admin.html","executive-mission-control.html","membership.html","podcasting/admin.html","podcasting/account.html","podcasting/login.html","podcasting/profile.html"],
  "Tacoma Nights": ["membership.html","member.html","fan-pass/","production/mission-control/","production/studio/","production/remote-host/","remote-hosts/index.html"],
  "CrowRules TV": ["membership.html","admin/","studio/"],
  "CrowRules Podcasting": ["account/","admin/","admin/legal/","admin/reviews/","studio/","studio/analytics/","live/studio/"],
  "CrowRules Members": ["join.html","membership.html","pages/member-dashboard.html","pages/member-profile.html","pages/member-settings.html"],
  "Tacoma Community Hub": ["member.html","admin.html","memorial-day/admin.html","new-years-eve-2027/admin.html","new-years-eve-2027/broadcast-studio.html"]
};

const concurrency = 14;
const maxPagesPerSite = 1800;
const timeoutMs = 16000;
const ignoredSchemes = /^(?:mailto:|tel:|javascript:|data:|blob:|about:)/i;
const assetExt = /\.(?:html?|xhtml|php|aspx?|md|txt|css|js|mjs|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|mp4|webm|mp3|ogg|wav|pdf|json|xml|webmanifest)(?:$|\?)/i;

function unique(values) { return [...new Set(values)]; }
function decodeEntities(value) {
  return value.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
}
function extractRefs(html, pageUrl) {
  const source = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  const refs = [];
  const pages = [];
  const add = (raw, kind) => {
    if (!raw || ignoredSchemes.test(raw.trim())) return;
    const cleaned = decodeEntities(raw.trim());
    if (!cleaned || cleaned.startsWith("#")) return;
    try {
      const u = new URL(cleaned, pageUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") return;
      if (u.origin !== new URL(pageUrl).origin) return;
      if (kind === "page") pages.push(u.href);
      else refs.push(u.href);
    } catch {}
  };
  for (const m of source.matchAll(/<(a|area)\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) add(m[2] ?? m[3] ?? m[4], "page");
  for (const m of source.matchAll(/<(?:script|img|source|video|audio|iframe|embed|input)\b[^>]*?\b(?:src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) add(m[1] ?? m[2] ?? m[3], "asset");
  for (const m of source.matchAll(/<link\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi)) {
    const tag = m[0];
    const rel = tag.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)?.[1] ?? "";
    if (/stylesheet|icon|manifest|preload|modulepreload|font/i.test(rel)) add(m[1] ?? m[2] ?? m[3], "asset");
  }
  for (const m of source.matchAll(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    for (const candidate of (m[1] ?? m[2] ?? "").split(",")) add(candidate.trim().split(/\s+/)[0], "asset");
  }
  for (const m of source.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi)) add(m[2], "asset");
  return { pages: unique(pages), assets: unique(refs) };
}
function underProject(url, base) {
  const u = new URL(url), b = new URL(base);
  return u.origin === b.origin && u.pathname.startsWith(b.pathname);
}
function normalize(url) {
  const u = new URL(url);
  u.hash = "";
  if (!assetExt.test(u.pathname) && !u.pathname.endsWith("/")) u.pathname += "/";
  return u.href;
}
async function request(url) {
  let response, body;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "CrowRules-Nested-Audit/1.0", accept: "text/html, text/css, */*" },
      signal: AbortSignal.timeout(timeoutMs)
    });
    body = await response.text();
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) break;
    await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
  }
  return { response, body };
}
async function pool(items, worker) {
  let cursor = 0;
  const out = [];
  await Promise.all(Array.from({length: Math.min(concurrency, items.length)}, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      out[index] = await worker(items[index]);
    }
  }));
  return out;
}
async function auditSite([name, root]) {
  const base = new URL(root);
  const queuedPages = [normalize(root), ...(criticalPages[name] || []).map(path => normalize(new URL(path, root).href))];
  const seenPages = new Set();
  const seenAssets = new Set();
  const issues = [];
  let htmlCount = 0, assetCount = 0, pageLimitHit = false;
  while (queuedPages.length && seenPages.size < maxPagesPerSite) {
    const batch = unique(queuedPages.splice(0, concurrency))
      .filter(url => !seenPages.has(url) && underProject(url, root));
    if (!batch.length) continue;
    for (const url of batch) seenPages.add(url);
    const fetched = await pool(batch, async url => {
      try {
        const {response, body} = await request(url);
        const type = response.headers.get("content-type") || "";
        if (!response.ok) issues.push({type:"page", status:response.status, url});
        if (response.ok && /text\/html/i.test(type)) {
          htmlCount++;
          const refs = extractRefs(body, response.url || url);
          return {url, pages:refs.pages, assets:refs.assets};
        }
        // A successful linked document (SVG, PDF, Markdown, etc.) is valid even when it is not HTML.
        return {url, pages:[], assets:[]};
      } catch (error) {
        issues.push({type:"page-fetch", status:"ERROR", url, detail:error.message});
        return {url, pages:[], assets:[]};
      }
    });
    for (const item of fetched) {
      for (const page of item.pages) {
        const normalized = normalize(page);
        if (underProject(normalized, root) && !seenPages.has(normalized)) queuedPages.push(normalized);
        else if (underProject(page, root) && !seenPages.has(page)) queuedPages.push(page);
      }
      for (const asset of item.assets) if (underProject(asset, root)) seenAssets.add(asset);
    }
  }
  if (queuedPages.length || seenPages.size >= maxPagesPerSite) pageLimitHit = true;

  const checkedAssets = new Set();
  const pendingAssets = [...seenAssets];
  while (pendingAssets.length) {
    const batch = unique(pendingAssets.splice(0, concurrency)).filter(url => !checkedAssets.has(url));
    if (!batch.length) continue;
    for (const url of batch) checkedAssets.add(url);
    await pool(batch, async url => {
      try {
        const {response, body} = await request(url);
        assetCount++;
        if (!response.ok) {
          issues.push({type:"asset", status:response.status, url});
          return;
        }
        const type = response.headers.get("content-type") || "";
        if (type.includes("text/css") || new URL(url).pathname.toLowerCase().endsWith(".css")) {
          const cssUrl = response.url || url;
          const refs = [];
          for (const match of body.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi)) refs.push(match[2]);
          for (const match of body.matchAll(/@import\s+(?:url\()?\s*(['"])([^'"]+)\1/gi)) refs.push(match[2]);
          for (const ref of refs) {
            if (!ref || ignoredSchemes.test(ref.trim()) || ref.trim().startsWith("#") || ref.trim().startsWith("%23")) continue;
            try {
              const resolved = new URL(decodeEntities(ref.trim()), cssUrl).href;
              if (underProject(resolved, root) && !checkedAssets.has(resolved)) {
                seenAssets.add(resolved);
                pendingAssets.push(resolved);
              }
            } catch {}
          }
        }
      } catch (error) {
        assetCount++;
        issues.push({type:"asset-fetch", status:"ERROR", url, detail:error.message});
      }
    });
  }
  const failedAssets = issues.filter(issue => issue.type.startsWith("asset")).length;
  return {name, root, pages:seenPages.size, html:htmlCount, assets:assetCount, failedAssets, issues, pageLimitHit};
}

const results = await pool(sites, auditSite);
let totalPages = 0, totalHtml = 0, totalAssets = 0, totalIssues = 0;
for (const result of results) {
  totalPages += result.pages; totalHtml += result.html; totalAssets += result.assets; totalIssues += result.issues.length;
  console.log((result.issues.length ? "ISSUES" : "PASS") + " | " + result.name +
    " | pages=" + result.pages + " | html=" + result.html + " | assets=" + result.assets +
    " | failures=" + result.issues.length + (result.pageLimitHit ? " | PAGE_LIMIT_REACHED" : ""));
  for (const issue of result.issues) console.log("  " + issue.type + " | " + issue.status + " | " + issue.url + (issue.detail ? " | " + issue.detail : ""));
}
console.log("\nCrowRules nested audit totals: " + results.length + " sites, " + totalPages +
  " pages discovered (" + totalHtml + " HTML responses), " + totalAssets + " local assets checked, " + totalIssues + " failures.");
if (results.some(r => r.pageLimitHit)) {
  console.error("At least one site reached the per-site crawl limit; audit is incomplete.");
  process.exitCode = 1;
}
if (totalIssues) process.exitCode = 1;
