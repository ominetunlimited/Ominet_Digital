import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteSettings } from "@/lib/site-settings";
import type { PromoCard, RailWidget } from "@/lib/site-settings-validate";
import { SOCIAL_ICONS } from "@/components/icons/SocialIcons";
import { getLatest, getTrending, getArchive, getCategories, getRailBooks, type RailKind, type RailLink } from "@/lib/rail-data";
import AdSlot from "@/components/AdSlot";
import NewsletterForm from "@/components/NewsletterForm";

const TITLES: Record<string, string> = { latest: "Latest publications", trending: "Trending articles", archive: "Archive", categories: "Categories", books: "Featured book", follow: "Follow and join", promo: "Featured", newsletter: "Newsletter" };
const KIND_LABEL: Record<PromoCard["kind"], string> = { book: "Book", affiliate: "Affiliate link", advert: "Sponsored", offer: "From Ominet Digital" };

// Reading order on phones and tablets, where both sides stack under the article: book, advert, trending, latest, categories, newsletter.
const ORDER: Record<string, number> = { books: 1, promo: 2, ad: 3, trending: 4, latest: 5, categories: 6, archive: 7, follow: 8, newsletter: 9 };

type Channel = { platform: keyof typeof SOCIAL_ICONS; label: string; url: string };

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
const live = (c: PromoCard, day: string) => c.enabled && (!c.startsOn || c.startsOn <= day) && (!c.endsOn || c.endsOn >= day);
const pathOf = (u: string) => { try { return new URL(u, "https://x.invalid").pathname.replace(/\/$/, ""); } catch { return u; } };

function Promo({ c }: { c: PromoCard }) {
  const external = !c.url.startsWith("/") && !/^https?:\/\/(www\.)?ominetdigital\.com\.ng/i.test(c.url);
  // Affiliate links and adverts are paid placements: marked as such for readers, and as sponsored for search engines.
  const rel = c.kind === "affiliate" || c.kind === "advert" ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer";
  const body = (
    <>
      {c.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.imageUrl} alt="" loading="lazy" decoding="async" width={640} height={400} className="rail-promo-img" />
      )}
      <span className="rail-promo-body">
        <span className="rail-promo-tag">{KIND_LABEL[c.kind]}</span>
        <span className="rail-promo-title">{c.title}</span>
        {c.text && <span className="rail-promo-text">{c.text}</span>}
        <span className="rail-promo-cta">{c.cta || (c.kind === "book" ? "View book" : "Learn more")} &rarr;</span>
      </span>
    </>
  );
  return external ? <a className="rail-promo" href={c.url} target="_blank" rel={rel}>{body}</a> : <Link className="rail-promo" href={c.url.startsWith("/") ? c.url : pathOf(c.url)}>{body}</Link>;
}

function Box({ type, label, children }: { type: string; label?: string; children: ReactNode }) {
  return (
    <section className={`rail-box rail-${type}`} style={{ "--o": ORDER[type] ?? 9 } as React.CSSProperties} aria-label={label ?? TITLES[type]}>
      <h2 className="rail-title">{label ?? TITLES[type]}</h2>
      {children}
    </section>
  );
}

async function Widget({ w, side, kind, slug, cards, hideBookPaths, channels }: { w: RailWidget; side: "left" | "right"; kind: RailKind; slug: string; cards: PromoCard[]; hideBookPaths: Set<string>; channels: Channel[] }) {
  if (w.type === "ad") {
    // Renders nothing at all unless an ad is switched on for this position: no placeholder, no empty frame.
    return <div className={`rail-adwrap rail-adwrap-${side}`} style={{ "--o": ORDER.ad } as React.CSSProperties}><AdSlot slotKey={side === "left" ? "rail_left" : "rail_right"} compact /></div>;
  }
  if (w.type === "promo") {
    if (cards.length === 0) return null;
    return <Box type="promo"><div className="rail-promos">{cards.map((c) => <Promo key={c.id} c={c} />)}</div></Box>;
  }
  if (w.type === "books") {
    const books = (await getRailBooks(w.count + hideBookPaths.size)).filter((b) => !hideBookPaths.has(pathOf(b.href))).slice(0, w.count);
    if (books.length === 0) return null;
    return (
      <Box type="books" label={w.count === 1 ? "Featured book" : "Books"}>
        <div className="rail-promos">
          {books.map((b) => (
            <Link key={b.href} className="rail-promo rail-book" href={b.href}>
              {b.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.coverUrl} alt="" loading="lazy" decoding="async" width={84} height={126} className="rail-book-cover" />
              )}
              <span className="rail-promo-body">
                {b.kind && <span className="rail-promo-tag">{b.kind}</span>}
                <span className="rail-promo-title">{b.title}</span>
                {b.excerpt && <span className="rail-promo-text rail-clamp">{b.excerpt}</span>}
                <span className="rail-promo-cta">View book &rarr;</span>
              </span>
            </Link>
          ))}
        </div>
      </Box>
    );
  }
  if (w.type === "follow") {
    if (channels.length === 0) return null;
    return (
      <Box type="follow">
        <ul className="rail-follow">
          {channels.map((s) => {
            const Icon = SOCIAL_ICONS[s.platform];
            return <li key={s.platform}><a href={s.url} target="_blank" rel="noopener noreferrer"><Icon size={18} /><span>{s.label}</span></a></li>;
          })}
        </ul>
      </Box>
    );
  }
  if (w.type === "newsletter") {
    return (
      <Box type="newsletter">
        <p className="rail-note">New writing and updates from Ominet Digital, straight to your inbox. Unsubscribe any time.</p>
        <NewsletterForm />
      </Box>
    );
  }
  let links: RailLink[] = [];
  if (w.type === "latest") links = await getLatest(kind, slug, w.count);
  else if (w.type === "trending") links = await getTrending(kind, slug, w.count);
  else if (kind === "blog" && w.type === "archive") links = await getArchive(w.count);
  else if (kind === "blog" && w.type === "categories") links = await getCategories(w.count);
  if (links.length === 0) return null;
  return (
    <Box type={w.type}>
      <ul className="rail-list">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.label}</Link>
            {l.meta && <span className="rail-meta">{l.meta}</span>}
          </li>
        ))}
      </ul>
    </Box>
  );
}

/**
 * Side panels for reading pages, set in Admin, Side panels.
 * Wide desktop (1280 px and up): left and right of the article, level with its top.
 * Below that: the same sections stack under the article in one fixed reading order.
 * Each kind of panel appears once per page (a second one is skipped), and a book shown as a card is not repeated in the book panel.
 * With panels off, or nothing to show, it returns the article untouched.
 */
export default async function SideRails({ kind, slug, children }: { kind: RailKind; slug: string; children: ReactNode }) {
  const { rails, social } = await getSiteSettings();
  const on = rails.enabled && (kind === "blog" ? rails.onBlog : rails.onArticles);
  const left = rails.left.filter((w) => w.enabled);
  const right = rails.right.filter((w) => w.enabled);
  if (!on || (left.length === 0 && right.length === 0)) return <>{children}</>;

  const channels = social.filter((x) => x.enabled && x.url) as Channel[];
  const day = today();
  const usedCards = new Set<string>();
  const usedTypes = new Set<string>();
  const shownBookPaths = new Set<string>();
  const plan = (list: RailWidget[], side: "left" | "right") => {
    const out: { w: RailWidget; side: "left" | "right"; cards: PromoCard[] }[] = [];
    for (const w of list) {
      // Adverts are the one panel that may appear on both sides; everything else once per page.
      if (w.type !== "ad") { if (usedTypes.has(w.type)) continue; usedTypes.add(w.type); }
      let cards: PromoCard[] = [];
      if (w.type === "promo") {
        cards = rails.promos.filter((c) => live(c, day) && (c.side === "both" || c.side === side) && !usedCards.has(c.id)).slice(0, w.count);
        cards.forEach((c) => { usedCards.add(c.id); if (c.kind === "book") shownBookPaths.add(pathOf(c.url)); });
      }
      out.push({ w, side, cards });
    }
    return out;
  };
  const leftPlan = plan(left, "left");
  const rightPlan = plan(right, "right");
  const render = (items: ReturnType<typeof plan>) => items.map(({ w, side, cards }) => <Widget key={`${side}-${w.type}`} w={w} side={side} kind={kind} slug={slug} cards={cards} hideBookPaths={shownBookPaths} channels={channels} />);
  return (
    <div className="rails-grid">
      <aside className="rail rail-left" aria-label="Browse">{render(leftPlan)}</aside>
      <div className="rails-main">{children}</div>
      <aside className="rail rail-right" aria-label="More to read">{render(rightPlan)}</aside>
    </div>
  );
}
