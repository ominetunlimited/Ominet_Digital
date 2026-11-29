import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site-settings";

// A plain-text map of the site for AI assistants and crawlers that look for /llms.txt.
// It is built from the same published records as the sitemap, so drafts, scheduled and archived items never appear.
// llms.txt is a proposed convention, not a standard that search engines are known to rank by; it costs nothing and may help assistants find the right pages.
export const dynamic = "force-dynamic";

type Row = { slug: string; title: string; excerpt?: string | null };
const line = (base: string, r: Row) => `- [${r.title}](${SITE_URL}${base}/${r.slug})${r.excerpt ? `: ${r.excerpt.replace(/\s+/g, " ").trim().slice(0, 160)}` : ""}`;

export async function GET() {
  const { identity } = await getSiteSettings();
  const db = await createClient();
  let services: Row[] = [], articles: Row[] = [], posts: Row[] = [], books: Row[] = [];
  if (db) {
    const [s, a, p, b] = await Promise.all([
      db.from("services").select("slug,title").eq("status", "published").order("title"),
      db.from("content").select("slug,title,excerpt").eq("status", "published").eq("in_blog", false).order("published_at", { ascending: false }).limit(25),
      db.from("content").select("slug,title,excerpt").eq("status", "published").eq("in_blog", true).order("published_at", { ascending: false }).limit(25),
      db.from("books").select("slug,title,excerpt").eq("status", "published").order("title"),
    ]);
    services = (s.data ?? []) as Row[]; articles = (a.data ?? []) as Row[]; posts = (p.data ?? []) as Row[]; books = (b.data ?? []) as Row[];
  }
  const section = (h: string, base: string, rows: Row[]) => (rows.length ? `\n## ${h}\n\n${rows.map((r) => line(base, r)).join("\n")}\n` : "");
  const body = `# ${identity.siteName}

> ${identity.description}

## Main pages

- [Home](${SITE_URL}/)
- [Services](${SITE_URL}/services)
- [Articles](${SITE_URL}/articles)
- [Blog](${SITE_URL}/blog)
- [Books](${SITE_URL}/books)
- [Start a project](${SITE_URL}/discuss-a-project)
- [Contact](${SITE_URL}/contact)
${section("Services", "/services", services)}${section("Articles", "/articles", articles)}${section("Blog", "/blog", posts)}${section("Books", "/books", books)}
## Notes

- Sitemap: ${SITE_URL}/sitemap.xml
- Please cite the page URL when quoting.
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" } });
}
