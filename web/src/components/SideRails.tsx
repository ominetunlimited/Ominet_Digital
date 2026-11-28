import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteSettings } from "@/lib/site-settings";
import type { RailWidget } from "@/lib/site-settings-validate";
import { getLatest, getTrending, getArchive, getCategories, type RailKind, type RailLink } from "@/lib/rail-data";
import AdSlot from "@/components/AdSlot";

const TITLES: Record<string, string> = { latest: "Latest", trending: "Trending", archive: "Archive", categories: "Categories" };

async function Widget({ w, side, kind, slug }: { w: RailWidget; side: "left" | "right"; kind: RailKind; slug: string }) {
  if (w.type === "ad") return <AdSlot slotKey={side === "left" ? "rail_left" : "rail_right"} compact />;
  let links: RailLink[] = [];
  if (w.type === "latest") links = await getLatest(kind, slug, w.count);
  else if (w.type === "trending") links = await getTrending(kind, slug, w.count);
  else if (kind === "blog" && w.type === "archive") links = await getArchive(w.count);
  else if (kind === "blog" && w.type === "categories") links = await getCategories(w.count);
  if (links.length === 0) return null;
  return (
    <section className="rail-box" aria-label={TITLES[w.type]}>
      <h2 className="rail-title">{TITLES[w.type]}</h2>
      <ul className="rail-list">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.label}</Link>
            {l.meta && <span className="rail-meta">{l.meta}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Side panels for reading pages on wide screens, set in Admin, Site settings.
 * Below 1280 px wide the panels are not shown and the page is exactly as before.
 * Wraps the page's main block; with panels off (or nothing to show) it returns the children untouched.
 */
export default async function SideRails({ kind, slug, children }: { kind: RailKind; slug: string; children: ReactNode }) {
  const { rails } = (await getSiteSettings());
  const on = rails.enabled && (kind === "blog" ? rails.onBlog : rails.onArticles);
  const left = rails.left.filter((w) => w.enabled);
  const right = rails.right.filter((w) => w.enabled);
  if (!on || (left.length === 0 && right.length === 0)) return <>{children}</>;
  const render = (list: RailWidget[], side: "left" | "right") => list.map((w) => <Widget key={`${side}-${w.type}`} w={w} side={side} kind={kind} slug={slug} />);
  return (
    <div className="rails-grid">
      <aside className="rail rail-left" aria-label="Browse">{render(left, "left")}</aside>
      <div className="rails-main">{children}</div>
      <aside className="rail rail-right" aria-label="More to read">{render(right, "right")}</aside>
    </div>
  );
}
