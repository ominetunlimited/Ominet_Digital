import { createClient } from "@/lib/supabase/server";
import { createClient as createAnon } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured } from "@/lib/supabase/env";
import { getArchiveMonths, getCategoryTree } from "@/lib/blog";

export type RailKind = "blog" | "article";
export type RailLink = { href: string; label: string; meta?: string };

const BASE: Record<RailKind, string> = { blog: "/blog", article: "/articles" };

/** Newest published items in this section, leaving out the page being read. */
export async function getLatest(kind: RailKind, exceptSlug: string, count: number): Promise<RailLink[]> {
  const db = await createClient();
  if (!db) return [];
  const { data } = await db.from("content").select("slug,title,published_at").eq("status", "published").eq("in_blog", kind === "blog").not("slug", "is", null).neq("slug", exceptSlug).order("published_at", { ascending: false }).limit(count);
  return (data ?? []).filter((r) => r.slug && r.title).map((r) => ({ href: `${BASE[kind]}/${r.slug}`, label: r.title as string }));
}

/** Most read in this section, from the same read counter shown on the cards. Empty until there are reads. */
export async function getTrending(kind: RailKind, exceptSlug: string, count: number): Promise<RailLink[]> {
  if (!supabaseConfigured) return [];
  try {
    const anon = createAnon(SUPABASE_URL!, SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: reads } = await anon.from("read_counts").select("slug,reads").eq("kind", kind === "blog" ? "blog" : "articles").neq("slug", exceptSlug).gt("reads", 0).order("reads", { ascending: false }).limit(30);
    const slugs = (reads ?? []).map((r) => r.slug as string);
    if (slugs.length === 0) return [];
    const { data: rows } = await anon.from("content").select("slug,title").eq("status", "published").eq("in_blog", kind === "blog").in("slug", slugs);
    const title = new Map((rows ?? []).map((r) => [r.slug as string, r.title as string]));
    return slugs.filter((s) => title.has(s)).slice(0, count).map((s) => ({ href: `${BASE[kind]}/${s}`, label: title.get(s)!, meta: `${(reads ?? []).find((r) => r.slug === s)?.reads ?? 0} reads` }));
  } catch {
    return [];
  }
}

/** Blog only: months with posts. */
export async function getArchive(count: number): Promise<RailLink[]> {
  const months = await getArchiveMonths();
  return months.slice(0, count).map((m) => ({ href: `/blog?month=${m.key}`, label: m.label, meta: String(m.count) }));
}

/** Blog only: top-level categories that have posts. */
export async function getCategories(count: number): Promise<RailLink[]> {
  const tree = await getCategoryTree();
  return tree.filter((c) => !c.parentId && c.count > 0).slice(0, count).map((c) => ({ href: `/blog/category/${c.slug}`, label: c.name, meta: String(c.count) }));
}

export type RailBook = { href: string; title: string; coverUrl: string | null; kind: string | null; excerpt: string | null };

/** Published books, newest first, for the "Books" panel. Managed in Admin, Books. */
export async function getRailBooks(count: number): Promise<RailBook[]> {
  const db = await createClient();
  if (!db) return [];
  const { data } = await db.from("books").select("slug,title,cover_image_url,kind,featured,year,excerpt").eq("status", "published").order("featured", { ascending: false }).order("year", { ascending: false }).limit(count);
  return (data ?? []).filter((b) => b.slug && b.title).map((b) => ({ href: `/books/${b.slug}`, title: b.title as string, coverUrl: (b.cover_image_url as string) || null, kind: (b.kind as string) || null, excerpt: (b.excerpt as string) || null }));
}
