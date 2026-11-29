// Live-site smoke test. Usage: node scripts/smoke.mjs [baseUrl]
// Exits non-zero when any check fails, so it can run after a deploy or on a schedule.
const base = (process.argv[2] || process.env.SMOKE_URL || "https://www.ominetdigital.com.ng").replace(/\/+$/, "");
const checks = [
  { path: "/", status: 200, contains: "<title>" },
  { path: "/services", status: 200 },
  { path: "/blog", status: 200 },
  { path: "/articles", status: 200 },
  { path: "/books", status: 200 },
  { path: "/discuss-a-project", status: 200 },
  { path: "/unsubscribe", status: 200, contains: "Unsubscribe" },
  { path: "/robots.txt", status: 200, contains: "Sitemap" },
  { path: "/sitemap.xml", status: 200, contains: "<urlset" },
  { path: "/llms.txt", status: 200, contains: "# " },
  { path: "/favicon.svg", status: 200 },
  // A missing page must be a real 404, never a 200 "soft 404".
  { path: "/this-page-does-not-exist-smoke-test", status: 404 },
  { path: "/blog/this-post-does-not-exist-smoke-test", status: 404 },
];
let failed = 0;
for (const c of checks) {
  try {
    const res = await fetch(base + c.path, { redirect: "manual", signal: AbortSignal.timeout(20000) });
    const body = c.contains ? await res.text() : "";
    const ok = res.status === c.status && (!c.contains || body.includes(c.contains));
    console.log(`${ok ? "PASS" : "FAIL"} ${c.path} -> ${res.status}${ok ? "" : ` (wanted ${c.status}${c.contains ? ` containing "${c.contains}"` : ""})`}`);
    if (!ok) failed++;
  } catch (e) {
    console.log(`FAIL ${c.path} -> ${e instanceof Error ? e.message : e}`);
    failed++;
  }
}
console.log(failed ? `\n${failed} check(s) failed on ${base}` : `\nAll ${checks.length} checks passed on ${base}`);
process.exit(failed ? 1 : 0);
