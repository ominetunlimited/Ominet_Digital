// Site settings: shape, defaults and validation. Dependency-free so it can be
// unit-tested. Everything stored here is PUBLIC (the site_settings table is
// publicly readable) — credentials and tokens never belong in it.

import { sanitizeRichHtml } from "@/lib/rich-text";
import { validateDestination, validateImageUrl } from "./ad-validate";
import { DEFAULT_PAGES, validatePages, type PagesSettings } from "./site-pages";

export type SocialPlatform = "facebook" | "instagram" | "x" | "linkedin" | "discord" | "github" | "whatsapp_channel" | "telegram_channel";
export type SocialLink = { platform: SocialPlatform; label: string; url: string; enabled: boolean };

export type SiteSettings = {
  identity: { siteName: string; description: string; logoUrl: string };
  contact: { supportEmail: string; bookingEmail: string; phone: string; whatsapp: string };
  social: SocialLink[];
  seo: { faviconUrl: string; defaultOgImageUrl: string; googleVerification: string };
  footer: { blurb: string; copyrightName: string; privacyUrl: string; termsUrl: string };
  homepage: { heroImageUrl: string; heroHeading: string; heroSubheading: string; showRecentWriting: boolean };
  about: { photoUrl: string; tagline: string; intro: string; bio: string };
  ecosystem: { profileVisible: boolean; profileMessage: string; cortexaVisible: boolean; cortexaMessage: string };
  comments: { requireSignIn: boolean };
  legal: { privacyHtml: string };
  pages: PagesSettings;
  rails: RailsSettings;
  mobileCta: MobileCtaSettings;
};

// Desktop side panels on reading pages. Each side is an ordered list; the admin can switch items off and reorder them.
export const RAIL_WIDGETS = ["ad", "promo", "books", "follow", "latest", "trending", "archive", "categories", "newsletter"] as const;
export type RailWidgetType = (typeof RAIL_WIDGETS)[number];
export type RailWidget = { type: RailWidgetType; enabled: boolean; count: number };
// Cards you place yourself: your own books, affiliate items, sponsored adverts, or your own offers.
export const PROMO_KINDS = ["book", "affiliate", "advert", "offer"] as const;
export type PromoKind = (typeof PROMO_KINDS)[number];
export type PromoSide = "left" | "right" | "both";
export type PromoCard = { id: string; kind: PromoKind; title: string; text: string; imageUrl: string; url: string; cta: string; side: PromoSide; enabled: boolean; startsOn: string; endsOn: string };
export type MobileCtaSettings = { enabled: boolean; label: string; url: string };
export type RailsSettings = { enabled: boolean; left: RailWidget[]; right: RailWidget[]; onBlog: boolean; onArticles: boolean; promos: PromoCard[] };

export type SectionName = keyof SiteSettings;
export const SECTION_KEYS: Record<SectionName, string> = {
  identity: "site_identity",
  contact: "site_contact",
  social: "site_social",
  seo: "site_seo",
  footer: "site_footer",
  homepage: "site_homepage",
  about: "site_about",
  ecosystem: "site_ecosystem",
  comments: "site_comments",
  legal: "site_legal",
  pages: "site_pages",
  rails: "site_rails",
  mobileCta: "site_mobile_cta",
};

const DESCRIPTION = "Ominet Digital is a Nigerian digital company working across publishing, media production, design, technology and professional services. We develop digital products, produce creative work and provide practical services for individuals, businesses and organisations.";

// What the About page has always said — kept as the default here so nothing
// on the live page changes until an admin edits it in Site settings.
const DEFAULT_BIO = [
  "Omini Nfawa is a Nigerian writer, researcher and media and communications specialist whose work moves between literature, research, storytelling and the everyday business of trying to make sense of Nigeria.",
  "He studied English and Literary Studies, which probably explains why he has spent a considerable amount of time arguing with sentences, stories and ideas. Writing came naturally. Media came with it. Technology arrived later and, rather than being politely ignored, became an adventure of its own.",
  "His work lives mainly in three places: writing, media, and digital innovation.",
  "As a writer, Omini works across fiction, essays, literary criticism, research and social commentary. His interests often circle around power, identity, inequality, childhood, culture, society and the strange ways ordinary people find themselves inside much bigger stories.",
  "His published and completed works include an analysis of Florence Oketona's Ashes in the Times, The Dual Edge of Religion, and An Analysis of the Representation of Violence Against the Male Child in African Fiction. The latter research also helped inspire his novel, A Child's Cry in the Savannah.",
  "He is also working on a growing body of social and political writing, including Our Politicians Have Gone Mad Again, Things Are Getting Out of Hand, and The Slow Funeral of Nigeria's Institutions, among other works.",
  "Media is another part of the same instinct. Omini works with video, photography, documentary storytelling, visual communication and creative production. For him, a camera is not simply a piece of equipment. It is another way of asking questions, noticing things and occasionally catching something that words would have missed.",
  "Technology is the newer adventure. Through Ominet Digital, he explores digital publishing, websites, software, creative technology and new ways of organising ideas and professional identity. PROFILE, for example, grew from an interest in how people can build a professional identity from the work they actually do, rather than endlessly rewriting the same CV.",
  "Ominet Digital is where these interests meet: writing, research, media, publishing, technology and creative work.",
  "There is no neat formula behind all of it. Omini is interested in ideas, but also in making things. He can spend hours thinking about a literary theory and then get distracted by a website that needs fixing. He likes books, cameras, good arguments, useful technology and stories that leave something behind after the last page.",
  "There is always a story behind the story. And this is where he keeps some of them.",
].join("\n\n");

/** What the site showed before settings existed — nothing changes until an admin edits something. */
export const DEFAULT_SETTINGS: SiteSettings = {
  identity: { siteName: "Ominet Digital", description: DESCRIPTION, logoUrl: "" },
  contact: { supportEmail: "info@ominetdigital.com.ng", bookingEmail: "info@ominetdigital.com.ng", phone: "", whatsapp: "" },
  social: [
    { platform: "facebook", label: "Facebook", url: "https://www.facebook.com/OminetUnlimited", enabled: true },
    { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/ominetunlimited/", enabled: true },
    { platform: "x", label: "X", url: "https://x.com/ominetmedia", enabled: true },
    { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/ominet", enabled: true },
    // Community channels: switched off until the address exists. Paste the invite or channel link in Admin → Site settings → Social links, then tick Show.
    { platform: "discord", label: "Discord", url: "", enabled: false },
    { platform: "github", label: "GitHub", url: "", enabled: false },
    { platform: "whatsapp_channel", label: "WhatsApp channel", url: "", enabled: false },
    { platform: "telegram_channel", label: "Telegram channel", url: "", enabled: false },
  ],
  seo: { faviconUrl: "", defaultOgImageUrl: "", googleVerification: "" },
  footer: { blurb: DESCRIPTION, copyrightName: "Ominet Digital", privacyUrl: "/privacy", termsUrl: "/terms" },
  homepage: {
    heroImageUrl: "",
    heroHeading: "Publishing, Creative Production\nand Digital Services.",
    heroSubheading: DESCRIPTION,
    showRecentWriting: true,
  },
  about: {
    photoUrl: "",
    tagline: "Writer · Researcher · Media & Communications Specialist",
    intro: "Creative troublemaker, occasionally.",
    bio: DEFAULT_BIO,
  },
  // Both start hidden (unlike every other section's defaults, which
  // preserve what the site already showed) — PROFILE and Cortexa Office are
  // still under development and were asked to be protected immediately.
  // Flip visible on when each is actually ready to be shown publicly.
  ecosystem: {
    profileVisible: false,
    profileMessage: "PROFILE is being built. Check back soon.",
    cortexaVisible: false,
    cortexaMessage: "Cortexa Office is being built. Check back soon.",
  },
  // Matches the behavior before this setting existed — sign-in was required.
  comments: { requireSignIn: true },
  // Empty = /privacy shows its own built-in text (what's live today).
  // Once an admin saves something here, that replaces it entirely.
  legal: { privacyHtml: "" },
  // Every page is on until an admin switches it off (Admin → Pages).
  pages: DEFAULT_PAGES,
  // On for reading pages. Ad items stay empty until an ad placement is activated in Admin, Advertising.
  rails: {
    enabled: true,
    onBlog: true,
    onArticles: true,
    left: [{ type: "books", enabled: true, count: 1 }, { type: "ad", enabled: true, count: 1 }, { type: "categories", enabled: true, count: 8 }],
    right: [{ type: "trending", enabled: true, count: 5 }, { type: "latest", enabled: true, count: 5 }, { type: "newsletter", enabled: true, count: 1 }, { type: "ad", enabled: true, count: 1 }],
    promos: [],
  },
  mobileCta: { enabled: true, label: "Start a project", url: "/discuss-a-project" },
};

export const PLATFORM_HOSTS: Record<SocialPlatform, string[]> = {
  facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com", "www.fb.com"],
  instagram: ["instagram.com", "www.instagram.com"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  linkedin: ["linkedin.com", "www.linkedin.com"],
  discord: ["discord.gg", "discord.com", "www.discord.com", "discordapp.com"],
  github: ["github.com", "www.github.com"],
  whatsapp_channel: ["whatsapp.com", "www.whatsapp.com", "chat.whatsapp.com", "wa.me"],
  telegram_channel: ["t.me", "telegram.me", "telegram.dog"],
};

const SOCIAL_LABELS: Record<SocialPlatform, string> = { facebook: "Facebook", instagram: "Instagram", x: "X", linkedin: "LinkedIn", discord: "Discord", github: "GitHub", whatsapp_channel: "WhatsApp channel", telegram_channel: "Telegram channel" };

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function validateIdentity(input: unknown): Result<SiteSettings["identity"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const siteName = str(o.siteName, 200);
  if (!siteName) return { ok: false, error: "Enter the site name." };
  if (siteName.length > 80) return { ok: false, error: "Keep the site name under 80 characters." };
  const description = str(o.description, 1000);
  if (description.length > 300) return { ok: false, error: "Keep the description under 300 characters (search engines cut it off)." };
  const logo = validateImageUrl(str(o.logoUrl, 500));
  if (!logo.ok) return { ok: false, error: `Logo: ${logo.error}` };
  return { ok: true, value: { siteName, description, logoUrl: logo.url ?? "" } };
}

export function validateContact(input: unknown): Result<SiteSettings["contact"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const supportEmail = str(o.supportEmail, 200);
  const bookingEmail = str(o.bookingEmail, 200);
  const phone = str(o.phone, 60);
  const whatsapp = str(o.whatsapp, 60);
  if (!EMAIL_RE.test(supportEmail)) return { ok: false, error: "Enter a valid support email." };
  if (!EMAIL_RE.test(bookingEmail)) return { ok: false, error: "Enter a valid booking email." };
  if (phone && !/^[+\d][\d\s().-]{4,38}$/.test(phone)) return { ok: false, error: "That phone number doesn't look right." };
  if (whatsapp && !/^[+\d][\d\s().-]{4,38}$/.test(whatsapp)) return { ok: false, error: "That WhatsApp number doesn't look right — include the country code, e.g. +234…" };
  return { ok: true, value: { supportEmail, bookingEmail, phone, whatsapp } };
}

export function validateSocial(input: unknown): Result<SiteSettings["social"]> {
  if (!Array.isArray(input)) return { ok: false, error: "Nothing to save." };
  const out: SocialLink[] = [];
  const seen = new Set<string>();
  for (const raw of input.slice(0, 12)) {
    const o = (raw ?? {}) as Record<string, unknown>;
    const platform = o.platform as SocialPlatform;
    if (!(platform in PLATFORM_HOSTS)) return { ok: false, error: "Unknown social network." };
    if (seen.has(platform)) return { ok: false, error: "Each network can only be listed once." };
    seen.add(platform);
    const enabled = Boolean(o.enabled);
    const label = str(o.label, 40) || platform;
    const urlText = str(o.url, 300);
    if (!urlText && !enabled) {
      out.push({ platform, label, url: "", enabled: false });
      continue;
    }
    const checked = validateDestination(urlText);
    if (!checked.ok || checked.url.startsWith("/")) return { ok: false, error: `${label}: enter the full https:// address of your profile.` };
    const host = new URL(checked.url).hostname.toLowerCase();
    if (!PLATFORM_HOSTS[platform].includes(host)) return { ok: false, error: `${label}: that link doesn't go to ${label}.` };
    out.push({ platform, label, url: checked.url, enabled });
  }
  // Settings saved before a network existed do not list it; add it switched off so it appears in the admin form.
  for (const platform of Object.keys(PLATFORM_HOSTS) as SocialPlatform[]) {
    if (!seen.has(platform)) out.push({ platform, label: SOCIAL_LABELS[platform], url: "", enabled: false });
  }
  return { ok: true, value: out };
}

export function validateSeo(input: unknown): Result<SiteSettings["seo"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const fav = validateImageUrl(str(o.faviconUrl, 500));
  if (!fav.ok) return { ok: false, error: `Favicon: ${fav.error}` };
  const og = validateImageUrl(str(o.defaultOgImageUrl, 500));
  if (!og.ok) return { ok: false, error: `Default share image: ${og.error}` };
  const googleVerification = str(o.googleVerification, 200).replace(/^content=/, "").replace(/^["']|["']$/g, "");
  if (googleVerification && !/^[A-Za-z0-9_-]{20,100}$/.test(googleVerification)) {
    return { ok: false, error: "The Search Console code is just the letters and numbers after content= in the verification tag." };
  }
  return { ok: true, value: { faviconUrl: fav.url ?? "", defaultOgImageUrl: og.url ?? "", googleVerification } };
}

export function validateFooter(input: unknown): Result<SiteSettings["footer"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const blurb = str(o.blurb, 1000);
  if (blurb.length > 300) return { ok: false, error: "Keep the footer text under 300 characters." };
  const copyrightName = str(o.copyrightName, 200);
  if (!copyrightName) return { ok: false, error: "Enter the name for the © line." };
  if (copyrightName.length > 80) return { ok: false, error: "Keep the © name under 80 characters." };
  const links: string[] = [];
  for (const [key, label] of [["privacyUrl", "Privacy policy"], ["termsUrl", "Terms"]] as const) {
    const t = str(o[key], 500);
    if (!t) {
      links.push("");
      continue;
    }
    const checked = validateDestination(t);
    if (!checked.ok) return { ok: false, error: `${label}: ${checked.error}` };
    links.push(checked.url);
  }
  return { ok: true, value: { blurb, copyrightName, privacyUrl: links[0], termsUrl: links[1] } };
}

export function validateHomepage(input: unknown): Result<SiteSettings["homepage"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const heroImg = validateImageUrl(str(o.heroImageUrl, 500));
  if (!heroImg.ok) return { ok: false, error: `Hero image: ${heroImg.error}` };
  const heroHeading = str(o.heroHeading, 200);
  if (!heroHeading) return { ok: false, error: "Enter the hero heading." };
  const heroSubheading = str(o.heroSubheading, 400);
  return {
    ok: true,
    value: { heroImageUrl: heroImg.url ?? "", heroHeading, heroSubheading, showRecentWriting: Boolean(o.showRecentWriting) },
  };
}

export function validateAbout(input: unknown): Result<SiteSettings["about"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const photo = validateImageUrl(str(o.photoUrl, 500));
  if (!photo.ok) return { ok: false, error: `Photo: ${photo.error}` };
  const tagline = str(o.tagline, 200);
  const intro = str(o.intro, 300);
  const bio = sanitizeRichHtml(str(o.bio, 40000));
  if (!bio) return { ok: false, error: "The bio can't be empty." };
  return { ok: true, value: { photoUrl: photo.url ?? "", tagline, intro, bio } };
}

export function validateEcosystem(input: unknown): Result<SiteSettings["ecosystem"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    value: {
      profileVisible: Boolean(o.profileVisible),
      profileMessage: str(o.profileMessage, 300) || DEFAULT_SETTINGS.ecosystem.profileMessage,
      cortexaVisible: Boolean(o.cortexaVisible),
      cortexaMessage: str(o.cortexaMessage, 300) || DEFAULT_SETTINGS.ecosystem.cortexaMessage,
    },
  };
}

export function validateComments(input: unknown): Result<SiteSettings["comments"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  return { ok: true, value: { requireSignIn: Boolean(o.requireSignIn) } };
}

export function validateLegal(input: unknown): Result<SiteSettings["legal"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  return { ok: true, value: { privacyHtml: sanitizeRichHtml(str(o.privacyHtml, 80000)) } };
}

function cleanWidgets(input: unknown): RailWidget[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: RailWidget[] = [];
  for (const w of input.slice(0, 8)) {
    const o = (w ?? {}) as Record<string, unknown>;
    const type = RAIL_WIDGETS.find((t) => t === o.type);
    // One of each kind per side, so a panel cannot be repeated by accident.
    if (!type || seen.has(type)) continue;
    seen.add(type);
    const n = Math.round(Number(o.count));
    out.push({ type, enabled: Boolean(o.enabled), count: Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : 5 });
  }
  return out;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanPromos(input: unknown): Result<PromoCard[]> {
  if (!Array.isArray(input)) return { ok: true, value: [] };
  const out: PromoCard[] = [];
  const ids = new Set<string>();
  for (const [i, raw] of input.slice(0, 24).entries()) {
    const o = (raw ?? {}) as Record<string, unknown>;
    const kind = PROMO_KINDS.find((k) => k === o.kind) ?? "offer";
    const title = str(o.title, 80);
    const name = title || `Card ${i + 1}`;
    if (!title) return { ok: false, error: `${name}: add a title.` };
    const text = str(o.text, 220);
    const cta = str(o.cta, 30);
    const side: PromoSide = o.side === "left" || o.side === "right" ? o.side : "both";
    const img = validateImageUrl(str(o.imageUrl, 500));
    if (!img.ok) return { ok: false, error: `${name}: picture: ${img.error}` };
    const urlText = str(o.url, 500);
    const dest = validateDestination(urlText);
    if (!dest.ok) return { ok: false, error: `${name}: ${dest.error}` };
    // Affiliate links and adverts leave the site, so they must be full https addresses.
    if ((kind === "affiliate" || kind === "advert") && dest.url.startsWith("/")) return { ok: false, error: `${name}: an affiliate or advert link must be the full https:// address.` };
    const startsOn = str(o.startsOn, 10);
    const endsOn = str(o.endsOn, 10);
    if ((startsOn && !DAY_RE.test(startsOn)) || (endsOn && !DAY_RE.test(endsOn))) return { ok: false, error: `${name}: dates must look like 2026-12-31.` };
    if (startsOn && endsOn && endsOn < startsOn) return { ok: false, error: `${name}: the end date is before the start date.` };
    let id = str(o.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || `p${Date.now().toString(36)}${i}`;
    while (ids.has(id)) id += "x";
    ids.add(id);
    out.push({ id, kind, title, text, imageUrl: img.url ?? "", url: dest.url, cta, side, enabled: Boolean(o.enabled), startsOn, endsOn });
  }
  return { ok: true, value: out };
}

export function validateMobileCta(input: unknown): Result<SiteSettings["mobileCta"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const label = str(o.label, 30) || "Start a project";
  const dest = validateDestination(str(o.url, 500) || "/discuss-a-project");
  if (!dest.ok) return { ok: false, error: `Button link: ${dest.error}` };
  return { ok: true, value: { enabled: Boolean(o.enabled), label, url: dest.url } };
}

export function validateRails(input: unknown): Result<SiteSettings["rails"]> {
  const o = (input ?? {}) as Record<string, unknown>;
  const promos = cleanPromos(o.promos);
  if (!promos.ok) return promos;
  return { ok: true, value: { enabled: Boolean(o.enabled), onBlog: Boolean(o.onBlog), onArticles: Boolean(o.onArticles), left: cleanWidgets(o.left), right: cleanWidgets(o.right), promos: promos.value } };
}

/** Rows from the table -> full settings, falling back to defaults for anything missing or malformed. */
export function mergeSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const by = new Map(rows.map((r) => [r.key, r.value]));
  const pick = <K extends SectionName>(name: K, validate: (v: unknown) => Result<SiteSettings[K]>): SiteSettings[K] => {
    const raw = by.get(SECTION_KEYS[name]);
    if (raw === undefined) return DEFAULT_SETTINGS[name];
    const checked = validate(raw);
    return checked.ok ? checked.value : DEFAULT_SETTINGS[name];
  };
  return {
    identity: pick("identity", validateIdentity),
    contact: pick("contact", validateContact),
    social: pick("social", validateSocial),
    seo: pick("seo", validateSeo),
    footer: pick("footer", validateFooter),
    homepage: pick("homepage", validateHomepage),
    about: pick("about", validateAbout),
    ecosystem: pick("ecosystem", validateEcosystem),
    comments: pick("comments", validateComments),
    legal: pick("legal", validateLegal),
    pages: pick("pages", validatePages),
    rails: pick("rails", validateRails),
    mobileCta: pick("mobileCta", validateMobileCta),
  };
}
