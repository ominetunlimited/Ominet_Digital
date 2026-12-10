import type { EcosystemProduct } from "@/lib/ecosystem-products";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { formatMoney } from "@/lib/money";
import {
  articles as mockArticles,
  books as mockBooks,
  upcomingBooks as mockUpcomingBooks,
  type Article,
  type Book,
} from "@/lib/content";

// Data layer: reads from Supabase once a project is configured, otherwise
// falls back to the bundled placeholder fixtures in lib/content.ts (dev
// fixtures only — see project/README.md section 53). Every function here
// is the single place page components go for content, so wiring the real
// database touches this file, not every page.

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatPrice(cents: number | null, currency: string | null): string | undefined {
  if (cents == null) return undefined;
  return formatMoney(cents, currency);
}

type ContentRow = {
  id: string;
  slug: string;
  title: string;
  dek: string | null;
  excerpt: string | null;
  type: string;
  status?: string;
  access: string;
  price_cents: number | null;
  currency: string | null;
  published_at: string | null;
  read_minutes: number | null;
  body?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  og_image_url?: string | null;
  featured_image_url?: string | null;
  video_url?: string | null;
  video_thumbnail_url?: string | null;
  attachment_format?: string | null;
  featured?: boolean | null;
  external_url?: string | null;
  external_label?: string | null;
  subcategory?: string | null;
};

function mapArticle(row: ContentRow): Article {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    dek: row.dek ?? undefined,
    excerpt: row.excerpt ?? "",
    status: row.status,
    category: row.type.toUpperCase(),
    subcategory: row.subcategory ?? undefined,
    access: row.access as Article["access"],
    price: formatPrice(row.price_cents, row.currency),
    date: formatDate(row.published_at),
    readTime: row.read_minutes ? `${row.read_minutes} min` : "",
    author: "Omini Nfawa",
    body: row.body ?? undefined,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    ogImageUrl: row.og_image_url ?? undefined,
    featuredImageUrl: row.featured_image_url ?? undefined,
    videoUrl: row.video_url ?? undefined,
    videoThumbnailUrl: row.video_thumbnail_url ?? undefined,
    attachmentFormat: row.attachment_format === "pdf" || row.attachment_format === "docx" ? row.attachment_format : undefined,
    featured: row.featured ?? false,
    externalUrl: row.external_url ?? undefined,
    externalLabel: row.external_label ?? undefined,
  };
}

export async function getArticles(): Promise<Article[]> {
  if (!supabaseConfigured) return mockArticles;
  const supabase = createPublicClient()!;
  let { data, error } = await supabase!
    .from("content")
    .select("id,slug,title,dek,excerpt,type,access,price_cents,currency,published_at,read_minutes,attachment_format,featured,external_url,external_label,subcategory")
    .eq("status", "published")
    .eq("in_blog", false) // blog articles live at /blog
    .order("published_at", { ascending: false });
  // 42703 = undefined column — attachment_format (0021_content_attachments.sql),
  // featured/external_url/external_label (0022_content_extras.sql), or
  // subcategory (0024_content_subcategory.sql) may not be applied to this
  // project yet. Retry without them.
  if (error?.code === "42703") {
    const fallback = await supabase!
      .from("content")
      .select("id,slug,title,dek,excerpt,type,access,price_cents,currency,published_at,read_minutes")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    data = fallback.data?.map((r) => ({ ...r, attachment_format: null, featured: null, external_url: null, external_label: null, subcategory: null })) ?? null;
    error = fallback.error;
  }
  if (error || !data) return mockArticles;
  return data.map(mapArticle);
}

export async function getLatestArticle(): Promise<Article | undefined> {
  const articles = await getArticles();
  return articles[0];
}

export async function getArticle(slug: string): Promise<Article | undefined> {
  if (!supabaseConfigured) return mockArticles.find((a) => a.slug === slug);
  const supabase = await createClient();
  let { data, error } = await supabase!
    .from("content")
    .select("id,slug,title,dek,excerpt,type,status,access,price_cents,currency,published_at,read_minutes,body,seo_title,seo_description,og_image_url,featured_image_url,video_url,video_thumbnail_url,attachment_format,featured,external_url,external_label,subcategory")
    .eq("slug", slug)
    .maybeSingle();
  // 42703 = undefined column — the video_url/video_thumbnail_url migration
  // (0003_video_fields.sql), attachment_format (0021_content_attachments.sql),
  // featured/external_url/external_label (0022_content_extras.sql), or
  // subcategory (0024_content_subcategory.sql) may not be applied to this
  // project yet. Retry without those columns so the rest of the article
  // still loads.
  if (error?.code === "42703") {
    ({ data, error } = await supabase!
      .from("content")
      .select("id,slug,title,dek,excerpt,type,status,access,price_cents,currency,published_at,read_minutes,body,seo_title,seo_description,og_image_url,featured_image_url")
      .eq("slug", slug)
      .maybeSingle());
  }
  if (error || !data) return undefined;
  return mapArticle(data);
}

type BookRow = {
  id: string;
  slug: string;
  title: string;
  kind: string;
  year: string | null;
  pages: string | null;
  excerpt: string | null;
  cover_image_url?: string | null;
  author_note?: string | null;
  author?: string | null;
  og_image_url?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  formats: string[] | null;
  status: string;
  featured?: boolean | null;
  book_purchase_links: { label: string; platform: string; url: string }[];
};

const BOOK_SELECT_MID = "id,slug,title,kind,year,pages,excerpt,cover_image_url,author_note,formats,status,featured,book_purchase_links(label,platform,url)";
// 0012_book_files.sql adds author + og_image_url; seo_* already existed.
const BOOK_SELECT = "id,slug,title,kind,year,pages,excerpt,cover_image_url,author_note,author,og_image_url,seo_title,seo_description,formats,status,featured,book_purchase_links(label,platform,url)";
// Fallback for before 0009_author_note.sql has been run — same "retry
// without the missing column" pattern used for video_url/video_thumbnail_url
// in content-actions.ts, so a pending migration can't take the whole Books
// section down to fake mock data via the catch-all error fallback below.
const BOOK_SELECT_SAFE = "id,slug,title,kind,year,pages,excerpt,cover_image_url,formats,status,featured,book_purchase_links(label,platform,url)";

function mapBook(row: BookRow): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    kind: row.kind,
    year: row.year ?? "",
    pages: row.pages ?? undefined,
    excerpt: row.excerpt ?? "",
    coverImageUrl: row.cover_image_url ?? undefined,
    authorNote: row.author_note ?? undefined,
    author: row.author ?? undefined,
    ogImageUrl: row.og_image_url ?? undefined,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    purchaseLinks: (row.book_purchase_links ?? []).map((l) => ({ label: l.label, platform: l.platform, url: l.url })),
    formats: row.formats ?? [],
    status: row.status,
    upcoming: row.status !== "published",
    featured: row.featured ?? false,
  };
}

export async function getBooks(): Promise<{ published: Book[]; upcoming: Book[] }> {
  if (!supabaseConfigured) return { published: mockBooks, upcoming: mockUpcomingBooks };
  const supabase = createPublicClient()!;
  let data: unknown;
  let error: { code?: string } | null;
  ({ data, error } = await supabase!.from("books").select(BOOK_SELECT).order("year", { ascending: false }));
  for (const sel of [BOOK_SELECT_MID, BOOK_SELECT_SAFE]) {
    if (error?.code !== "42703" && error?.code !== "PGRST204") break;
    ({ data, error } = await supabase!.from("books").select(sel).order("year", { ascending: false }));
  }
  if (error || !data) return { published: mockBooks, upcoming: mockUpcomingBooks };
  const mapped = (data as unknown as BookRow[]).map(mapBook);
  return {
    published: mapped.filter((b) => !b.upcoming),
    upcoming: mapped.filter((b) => b.upcoming),
  };
}

export async function getFeaturedBook(): Promise<Book | undefined> {
  const { published } = await getBooks();
  if (published.length === 0) return undefined;
  return published.find((b) => b.featured) ?? published[0];
}

/** Up to `n` books for the homepage: staff picks first, then the newest, so two works can be shown side by side. */
export async function getFeaturedBooks(n = 2): Promise<Book[]> {
  const { published } = await getBooks();
  return [...published.filter((b) => b.featured), ...published.filter((b) => !b.featured)].slice(0, n);
}

export async function getBook(slug: string): Promise<Book | undefined> {
  if (!supabaseConfigured) return mockBooks.find((b) => b.slug === slug);
  const supabase = await createClient();
  let data: unknown;
  let error: { code?: string } | null;
  ({ data, error } = await supabase!.from("books").select(BOOK_SELECT).eq("slug", slug).maybeSingle());
  for (const sel of [BOOK_SELECT_MID, BOOK_SELECT_SAFE]) {
    if (error?.code !== "42703" && error?.code !== "PGRST204") break;
    ({ data, error } = await supabase!.from("books").select(sel).eq("slug", slug).maybeSingle());
  }
  if (error || !data) return undefined;
  return mapBook(data as unknown as BookRow);
}

export async function getAllSlugs() {
  type SlugEntry = { slug: string; updatedAt: string | null };
  if (!supabaseConfigured) {
    return {
      articles: mockArticles.map((a): SlugEntry => ({ slug: a.slug, updatedAt: null })),
      books: mockBooks.map((b): SlugEntry => ({ slug: b.slug, updatedAt: null })),
      services: [] as SlugEntry[],
    };
  }
  const supabase = createPublicClient()!;
  const [{ data: articleRows }, { data: bookRows }, { data: serviceRows }] = await Promise.all([
    supabase!.from("content").select("slug,updated_at").eq("status", "published").eq("in_blog", false),
    supabase!.from("books").select("slug,updated_at"),
    supabase!.from("services").select("slug,updated_at").eq("status", "published"),
  ]);
  // updatedAt is the record's real last-edit time, so the sitemap can report an honest lastmod.
  const toEntry = (r: { slug: unknown; updated_at?: unknown }): SlugEntry => ({ slug: r.slug as string, updatedAt: (r.updated_at as string | null) ?? null });
  return {
    articles: (articleRows ?? []).map(toEntry),
    books: (bookRows ?? []).map(toEntry),
    services: (serviceRows ?? []).map(toEntry),
  };
}

export type Product = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  imageUrl?: string;
  priceCents: number | null;
  currency: string;
  access: string;
  externalUrl?: string;
  externalLabel?: string;
  affiliateDisclosure?: string;
};

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price_cents: number | null;
  currency: string | null;
  access: string;
  external_url: string | null;
  external_label: string | null;
  affiliate_disclosure: string | null;
};

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? undefined,
    imageUrl: row.image_url ?? undefined,
    priceCents: row.price_cents,
    currency: row.currency ?? "NGN",
    access: row.access,
    externalUrl: row.external_url ?? undefined,
    externalLabel: row.external_label ?? undefined,
    affiliateDisclosure: row.affiliate_disclosure ?? undefined,
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!
    .from("products")
    .select("id,slug,title,description,image_url,price_cents,currency,access,external_url,external_label,affiliate_disclosure")
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return (data as ProductRow[]).map(mapProduct);
}

export type ServiceFaq = { question: string; answer: string };

export type Service = {
  id: string;
  slug: string;
  title: string;
  shortDescription?: string;
  fullDescription?: string;
  featuredImageUrl?: string;
  gallery: string[];
  category?: string;
  priceCents: number | null;
  currency: string;
  pricingMode: string;
  duration?: string;
  availability?: string;
  locationMode: string;
  bookingEnabled: boolean;
  requirements?: string;
  faq: ServiceFaq[];
  externalBookingUrl?: string;
  ctaLabel?: string;
  featured: boolean;
  seoTitle?: string;
  seoDescription?: string;
  ogImageUrl?: string;
  status?: string;
};

type ServiceRow = {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  full_description: string | null;
  featured_image_url: string | null;
  gallery: string[] | null;
  category: string | null;
  price_cents: number | null;
  currency: string | null;
  pricing_mode: string;
  duration: string | null;
  availability: string | null;
  location_mode: string;
  booking_enabled: boolean;
  requirements: string | null;
  faq: ServiceFaq[] | null;
  external_booking_url: string | null;
  cta_label: string | null;
  featured: boolean;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  status?: string;
};

const SERVICE_SELECT =
  "id,slug,title,short_description,full_description,featured_image_url,gallery,category,price_cents,currency,pricing_mode,duration,availability,location_mode,booking_enabled,requirements,faq,external_booking_url,cta_label,featured,seo_title,seo_description,og_image_url,status";

function mapService(row: ServiceRow): Service {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description ?? undefined,
    fullDescription: row.full_description ?? undefined,
    featuredImageUrl: row.featured_image_url ?? undefined,
    gallery: row.gallery ?? [],
    category: row.category ?? undefined,
    priceCents: row.price_cents,
    currency: row.currency ?? "NGN",
    pricingMode: row.pricing_mode,
    duration: row.duration ?? undefined,
    availability: row.availability ?? undefined,
    locationMode: row.location_mode,
    bookingEnabled: row.booking_enabled,
    requirements: row.requirements ?? undefined,
    faq: row.faq ?? [],
    externalBookingUrl: row.external_booking_url ?? undefined,
    ctaLabel: row.cta_label ?? undefined,
    featured: row.featured,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    ogImageUrl: row.og_image_url ?? undefined,
    status: row.status,
  };
}

export async function getServices(): Promise<Service[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!
    .from("services")
    .select(SERVICE_SELECT)
    .eq("status", "published")
    .order("display_order", { ascending: true });
  if (error || !data) return [];
  return (data as unknown as ServiceRow[]).map(mapService);
}

export async function getService(slug: string): Promise<Service | undefined> {
  if (!supabaseConfigured) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase!
    .from("services")
    .select(SERVICE_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return undefined;
  return mapService(data as unknown as ServiceRow);
}

export type MediaImage = { id: string; url: string; title: string | null; altText: string | null; caption: string | null };
export type HeroSlide = { id: string; url: string; altText: string | null; attribution: string | null; attributionUrl: string | null };
export type PartnerApp = { id: string; title: string; description: string; url: string; imageUrl: string | null; services: string[]; internal: boolean };

/**
 * Partner apps for the Partners & Services strip. Read from ecosystem_products
 * (kind "partner", switched on). If that table is missing or unreachable the
 * older ecosystem_apps list is used instead, so the strip never goes blank
 * because of a database change.
 */
export async function getPartnerApps(limit = 12): Promise<PartnerApp[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!
    .from("ecosystem_products")
    .select("id,key,kind,name,description,url,logo_url,services")
    .in("kind", ["partner", "product"])
    .eq("enabled", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error || !data) return getLegacyPartnerApps(limit);
  return data
    .map((r) => {
      const internal = r.kind === "product";
      return {
        id: r.id,
        title: r.name,
        description: r.description ?? "",
        url: internal ? `/ecosystem/${r.key}` : ((r.url as string | null) ?? ""),
        imageUrl: r.logo_url,
        services: Array.isArray(r.services) ? (r.services as string[]) : [],
        internal,
      };
    })
    .filter((r) => r.url);
}

/** One product's public record (logo, services, tutorials) by its key, or null when missing or switched off. */
export async function getEcosystemProduct(key: string): Promise<EcosystemProduct | null> {
  if (!supabaseConfigured) return null;
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!
    .from("ecosystem_products")
    .select("id,key,kind,name,tagline,description,url,app_url,logo_url,services,tutorials,enabled,display_order")
    .eq("key", key)
    .eq("enabled", true)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    key: data.key,
    kind: data.kind,
    name: data.name,
    tagline: data.tagline ?? "",
    description: data.description ?? "",
    url: data.url ?? "",
    appUrl: data.app_url ?? "",
    logoUrl: data.logo_url ?? "",
    services: Array.isArray(data.services) ? data.services : [],
    tutorials: Array.isArray(data.tutorials) ? data.tutorials : [],
    enabled: data.enabled,
    displayOrder: data.display_order,
  };
}

/** Public (visibility='public') ecosystem apps, for the Partners & Services strip (homepage, Profile, Cortexa Office). */
async function getLegacyPartnerApps(limit = 12): Promise<PartnerApp[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  let { data, error } = await supabase!
    .from("ecosystem_apps")
    .select("id,title,description,url,image_url")
    .eq("visibility", "public")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(limit);
  // 42703/PGRST204 = undefined column — image_url (0030) may not be applied
  // to this project yet. Retry without it so the strip still shows entries.
  if (error?.code === "42703" || error?.code === "PGRST204") {
    const fallback = await supabase!
      .from("ecosystem_apps")
      .select("id,title,description,url")
      .eq("visibility", "public")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(limit);
    data = (fallback.data ?? []).map((r) => ({ ...r, image_url: null }));
    error = fallback.error;
  }
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id, title: r.title, description: r.description ?? "", url: r.url, imageUrl: r.image_url, services: [], internal: false }));
}
export type VideoPost = { slug: string; title: string; videoUrl: string; videoThumbnailUrl?: string; readMinutes: number | null };

export async function getHeroSlides(limit = 8): Promise<HeroSlide[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  let { data, error } = await supabase!
    .from("media_assets")
    .select("id,url,alt_text,attribution,attribution_url")
    .eq("kind", "image")
    .eq("show_on_hero", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(limit);
  // 42703/PGRST204 = undefined column — show_on_hero/attribution_url (0029)
  // may not be applied to this project yet. Until then, show nothing here
  // rather than every image in the library — same reasoning as getMediaPhotos.
  if (error?.code === "42703" || error?.code === "PGRST204") {
    data = [];
    error = null;
  }
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id, url: r.url, altText: r.alt_text, attribution: r.attribution, attributionUrl: r.attribution_url }));
}

export async function getMediaPhotos(limit = 8): Promise<MediaImage[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  let { data, error } = await supabase!
    .from("media_assets")
    .select("id,url,title,alt_text,caption")
    .eq("kind", "image")
    .eq("show_on_photography", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(limit);
  // 42703/PGRST204 = undefined column — show_on_photography (0027) may not
  // be applied to this project yet. Until it is, show nothing here rather
  // than every image in the library (covers, the logo, etc.) — that's
  // the whole point of the column, so there's no safe fallback query.
  if (error?.code === "42703" || error?.code === "PGRST204") {
    data = [];
    error = null;
  }
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id, url: r.url, title: r.title, altText: r.alt_text, caption: r.caption }));
}

export async function getVideoPosts(limit = 6): Promise<VideoPost[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!
    .from("content")
    .select("slug,title,video_url,video_thumbnail_url,read_minutes")
    .eq("status", "published")
    .not("video_url", "is", null)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map((r) => ({ slug: r.slug, title: r.title, videoUrl: r.video_url as string, videoThumbnailUrl: r.video_thumbnail_url ?? undefined, readMinutes: r.read_minutes }));
}

export async function searchContent(query: string) {
  const q = query.trim();
  if (!q) return { articles: [] as Article[], books: [] as Book[] };
  if (!supabaseConfigured) {
    const lower = q.toLowerCase();
    return {
      articles: mockArticles.filter((a) => a.title.toLowerCase().includes(lower) || a.excerpt.toLowerCase().includes(lower)),
      books: mockBooks.filter((b) => b.title.toLowerCase().includes(lower)),
    };
  }
  const supabase = await createClient();
  const [{ data: articleRows }, { data: bookRows }] = await Promise.all([
    supabase!
      .from("content")
      .select("id,slug,title,dek,excerpt,type,access,price_cents,currency,published_at,read_minutes")
      .eq("status", "published")
      .ilike("title", `%${q}%`)
      .limit(10),
    supabase!.from("books").select("slug,title,kind,year,pages,excerpt,formats,status,book_purchase_links(label,platform,url)").ilike("title", `%${q}%`).limit(10),
  ]);
  return {
    articles: (articleRows ?? []).map(mapArticle),
    books: ((bookRows ?? []) as unknown as BookRow[]).map(mapBook),
  };
}

/** Added products (kind "product") that are live, for the sitemap. */
export async function getProductPages(): Promise<{ key: string; updatedAt: string | null }[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient()!;
  const { data, error } = await supabase!.from("ecosystem_products").select("key,updated_at").eq("kind", "product").eq("enabled", true);
  if (error || !data) return [];
  return data.map((r) => ({ key: r.key, updatedAt: r.updated_at }));
}
