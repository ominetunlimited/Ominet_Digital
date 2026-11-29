# Audit status against the technical brief

**Update, 29 November 2026 (later).** Items 1 to 3, 5, 7, 8 and 9 below were fixed (PRs #54 to #62). Items 4 and 6 were wrongly listed as defects: production already serves an `og:image` (og-default.png), `summary_large_image` and the title "Ominet Digital | Publishing, Design and Media". The homepage still has no WebPage schema (Organization, Person and WebSite are present); that is a minor optional addition. Newsletter unsubscribe with reasons and double opt-in were added. Public view counts now show only on articles and blog posts.

Date: 29 November 2026. Scope: the 15-phase brief (audit, Google indexing recovery, SEO, AI discoverability, security, reliability). Rule applied: nothing is marked done without evidence. Search Console, GA4, AdSense and Core Web Vitals field data were not accessible from the build environment, so they are listed as unverified, not as passed.

## Done and verified
- Crawl basics: `robots.txt` and `sitemap.xml` generated from live content; apex and vercel.app redirect (308) to www; HTTPS enforced.
- Missing addresses return a real HTTP 404 (catch-all route with redirect table). A regression I introduced in PR #45 (root `loading.tsx` made missing pages return 200) was found during this audit and fixed in PR #52. Verified on production.
- Metadata, canonical URLs and structured data (Organization, Article, Book, Service, Breadcrumb) present on content pages.
- Security headers and CSP in `next.config.ts`; Supabase row level security enabled; admin gated; secrets not committed (`.env.local` is untracked).
- Consent manager (accept, reject non-essential, manage) gating analytics.
- Navigation: previous, next, section, home and back-to-top on all content pages; desktop side panels controlled from the admin centre.
- Self-hosted Archivo font; AVIF/WebP images.
- Search results pages now carry `noindex` (this change).

## Needs attention (defects found, not yet fixed)
1. Accessibility (axe): `color-contrast` serious, about 104 nodes; `label-content-name-mismatch` serious, about 34 nodes.
2. `/discuss-a-project` overflows horizontally by 4 px at 320 px width.
3. No `llms.txt`.
4. No default Open Graph image; homepage has no `og:image`; Twitter card is `summary`.
5. No SVG favicon.
6. Homepage title is only "Ominet Digital"; no WebPage schema (NEXT_STEPS item 8b).
7. No dismissible sticky mobile call to action.
8. No automated tests, CI checks or uptime monitoring.
9. Newsletter has no double opt-in.

## Owner actions (cannot be done from code)
- Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` and confirm hits in GA4 Realtime.
- Resubmit the sitemap in Search Console and export the 16-URL indexing report. Only 8 pages could be confirmed, so no indexing diagnosis is claimed.
- Rotate Mailgun credentials; enable 2FA and leaked-password protection in Supabase.
- Legal review of privacy and cookie wording.
- AdSense approval, consent decision and slot IDs.
- Replace placeholder content in the doctrine article.
- Test signed-in admin features and real phone shares; confirm the icon pack licence.

## Unmeasured
Core Web Vitals field data, indexing status, GA4 data and search performance. Treat these as unknown until measured.
