import { createClient } from "@/lib/supabase/server";

export type PageKind = "article" | "blog" | "book" | "service";
export type Neighbour = { href: string; title: string };

const BASE: Record<PageKind, string> = { article: "/articles", blog: "/blog", book: "/books", service: "/services" };
export const SECTION: Record<PageKind, { href: string; label: string }> = {
  article: { href: "/articles", label: "Articles" },
  blog: { href: "/blog", label: "Blog" },
  book: { href: "/books", label: "Books" },
  service: { href: "/services", label: "Services" },
};

/**
 * The published items either side of this one, in the order the section lists them (newest first;
 * services follow their display order). `previous` is the item before it in that list, `next` the one after.
 * Uses the request-scoped client, so a visitor only ever gets published items.
 */
export async function getNeighbours(kind: PageKind, slug: string): Promise<{ previous: Neighbour | null; next: Neighbour | null }> {
  const db = await createClient();
  if (!db) return { previous: null, next: null };
  type Row = { slug: string | null; title: string | null };
  let rows: Row[] = [];
  if (kind === "article" || kind === "blog") {
    const { data } = await db.from("content").select("slug,title").eq("status", "published").eq("in_blog", kind === "blog").not("slug", "is", null).order("published_at", { ascending: false }).limit(500);
    rows = data ?? [];
  } else if (kind === "book") {
    const { data } = await db.from("books").select("slug,title").eq("status", "published").not("slug", "is", null).order("created_at", { ascending: false }).limit(500);
    rows = data ?? [];
  } else {
    const { data } = await db.from("services").select("slug,title").eq("status", "published").not("slug", "is", null).order("display_order", { ascending: true }).limit(500);
    rows = data ?? [];
  }
  const i = rows.findIndex((r) => r.slug === slug);
  if (i < 0) return { previous: null, next: null };
  const toN = (r?: Row): Neighbour | null => (r?.slug && r.title ? { href: `${BASE[kind]}/${r.slug}`, title: r.title } : null);
  return { previous: toN(rows[i - 1]), next: toN(rows[i + 1]) };
}
