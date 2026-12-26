#!/usr/bin/env node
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

async function check([name, url]) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "CrowRules-Live-Site-Check/1.0", accept: "text/html" },
      signal: AbortSignal.timeout(20000)
    });
    const body = await response.text();
    const title = body.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i)?.[1]?.replace(/\\s+/g, " ").trim() || "(no page title)";
    const html = /text\\/html/i.test(response.headers.get("content-type") || "");
    const passed = response.ok && html && !/^(page not found|404[: -])/i.test(title);
    return { name, url, status: response.status, title, passed, finalUrl: response.url };
  } catch (error) {
    return { name, url, status: "ERROR", title: error.message, passed: false, finalUrl: url };
  }
}

const results = await Promise.all(sites.map(check));
for (const result of results) {
  console.log((result.passed ? "PASS" : "FAIL") + " | " + result.status + " | " + result.name + " | " + result.title + " | " + result.finalUrl);
}
const failed = results.filter(result => !result.passed);
console.log("\\nCompany live-site check: " + (results.length - failed.length) + "/" + results.length + " passed.");
if (failed.length) process.exitCode = 1;
