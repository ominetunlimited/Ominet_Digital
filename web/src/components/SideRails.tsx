import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteSettings } from "@/lib/site-settings";
import type { PromoCard, RailWidget } from "@/lib/site-settings-validate";
import { SOCIAL_ICONS } from "@/components/icons/SocialIcons";
import { getLatest, getTrending, getArchive, getCategories, getRailBooks, type RailKind, type RailLink } from "@/lib/rail-data";
import AdSlot from "@/components/AdSlot";

const TITLES: Record<string, string> = { latest: "Latest", trending: "Trending", archive: "Archive", categories: "Categories", books: "Books", follow: "Follow and join", promo: "Featured" };
const KIND_LABEL: Record<PromoCard["kind"], string> = { book: "Book", affiliate: "Affiliate link", advert: "Sponsored", offer: "From Ominet Digital" };

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
const live = (c: PromoCard, day: string) => c.enabled && (!c.startsOn || c.startsOn <= day) && (!c.endsOn || c.endsOn >= day);

function Promo({ c }: { c: PromoCard }) {
  const external = !c.url.startsWith("/");
  // Affiliate links and adverts are paid placements: marked as such for readers, and as sponsored for search engines.
  const rel = c.kind === "affiliate" || c.kind === "advert" ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer";
  const body = (
    <>
      {c.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.imageUrl} alt="" loading="lazy" decoding="async" className="rail-promo-img" />
      )}
      <span className="rail-promo-body">
        <span className="rail-promo-tag">{KIND_LABEL[c.kind]}</span>
        <span className="rail-promo-title">{c.title}</span>
        {c.text && <span className="rail-promo-text">{c.text}</span>}
        <span className="rail-promo-cta">{c.cta || (c.kind === "book" ? "View book" : "Learn more")} &rarr;</span>
      </span>
    </>
  );
  return external ? <a className="rail-promo" href={c.url} target="_blank" rel={rel}>{body}</a> : <Link className="rail-promo" href={c.url}>{body}</Link>;
}

async function Widget({ w, side, kind, slug, promos, social }: { w: RailWidget; side: "left" | "right"; kind: RailKind; slug: string; promos: PromoCard[]; social: { platform: keyof typeof SOCIAL_ICONS; label: string; url: string }[] }) {
  if (w.type === "promo") {
    const cards = promos.filter((c) => live(c, today()) && (c.side === "both" || c.side === side)).slice(0, w.count);
    if (cards.length === 0) return null;
    return <section className="rail-box" aria-label={TITLES.promo}><h2 className="rail-title">{TITLES.promo}</h2><div className="rail-promos">{cards.map((c) => <Promo key={c.id} c={c} />)}</div></section>;
  }
  if (w.type === "books") {
    const books = await getRailBooks(w.count);
    if (books.length === 0) return null;
    return (
      <section className="rail-box" aria-label={TITLES.books}>
        <h2 className="rail-title">{TITLES.books}</h2>
        <div className="rail-promos">
          {books.map((b) => (
            <Link key={b.href} className="rail-promo rail-book" href={b.href}>
              {b.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.coverUrl} alt="" loading="lazy" decoding="async" className="rail-book-cover" />
              )}
              <span className="rail-promo-body">
                {b.kind && <span className="rail-promo-tag">{b.kind}</span>}
                <span className="rail-promo-title">{b.title}</span>
                <span className="rail-promo-cta">View book &rarr;</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    );
  }
  if (w.type === "follow") {
    if (social.length === 0) return null;
    return (
      <section className="rail-box" aria-label={TITLES.follow}>
        <h2 className="rail-title">{TITLES.follow}</h2>
        <ul className="rail-follow">
          {social.map((s) => {
            const Icon = SOCIAL_ICONS[s.platform];
            return <li key={s.platform}><a href={s.url} target="_blank" rel="noopener noreferrer"><Icon size={18} /><span>{s.label}</span></a></li>;
          })}
        </ul>
      </section>
    );
  }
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
  const { rails, social } = await getSiteSettings();
  const channels = social.filter((x) => x.enabled && x.url);
  const on = rails.enabled && (kind === "blog" ? rails.onBlog : rails.onArticles);
  const left = rails.left.filter((w) => w.enabled);
  const right = rails.right.filter((w) => w.enabled);
  if (!on || (left.length === 0 && right.length === 0)) return <>{children}</>;
  const render = (list: RailWidget[], side: "left" | "right") => list.map((w) => <Widget key={`${side}-${w.type}`} w={w} side={side} kind={kind} slug={slug} promos={rails.promos} social={channels} />);
  return (
    <div className="rails-grid">
      <aside className="rail rail-left" aria-label="Browse">{render(left, "left")}</aside>
      <div className="rails-main">{children}</div>
      <aside className="rail rail-right" aria-label="More to read">{render(right, "right")}</aside>
    </div>
  );
}
