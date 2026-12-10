"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/guard";
import { slugify } from "@/lib/slug";
import { validateImageUrl } from "@/lib/ad-validate";
import { parseTutorials, type EcosystemProduct } from "@/lib/ecosystem-products";
import { SITE_PAGES } from "@/lib/site-pages";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function staffClient() {
  const auth = await requireStaff();
  if (!auth.ok) return { ok: false as const, error: auth.error };
  return { ok: true as const, supabase: auth.supabase };
}

export async function listEcosystemProducts(): Promise<EcosystemProduct[]> {
  const check = await staffClient();
  if (!check.ok) return [];
  const { data } = await check.supabase
    .from("ecosystem_products")
    .select("id,key,kind,name,tagline,description,url,app_url,logo_url,services,tutorials,enabled,display_order")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return (data ?? []).map((r) => ({
    id: r.id,
    key: r.key,
    kind: r.kind,
    name: r.name,
    tagline: r.tagline ?? "",
    description: r.description ?? "",
    url: r.url ?? "",
    appUrl: r.app_url ?? "",
    logoUrl: r.logo_url ?? "",
    services: Array.isArray(r.services) ? r.services : [],
    tutorials: Array.isArray(r.tutorials) ? r.tutorials : [],
    enabled: r.enabled,
    displayOrder: r.display_order,
  }));
}

export type ProductInput = {
  id?: string;
  /** "own" products are the site's built-in pages; new ones are "product" (gets its own page) or "partner" (external link). */
  kind: "own" | "partner" | "product";
  name: string;
  tagline: string;
  description: string;
  /** The external link, used by partner entries only. */
  url: string;
  /** The product's own app, opened by its Explore / Visit buttons. */
  appUrl: string;
  logoUrl: string;
  services: string; // one per line
  tutorials: string; // "Title | https://address" per line
  enabled: boolean;
};

const isHttp = (v: string) => /^https?:\/\//i.test(v);

export async function saveEcosystemProduct(input: ProductInput): Promise<ActionResult> {
  const check = await staffClient();
  if (!check.ok) return check;
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Enter a name." };
  const url = input.url.trim();
  if (input.kind === "partner" && !isHttp(url)) return { ok: false, error: "Enter the partner's full https:// link." };
  const appUrl = input.appUrl.trim();
  if (appUrl && !isHttp(appUrl)) return { ok: false, error: "The app address must be a full https:// address." };
  const img = validateImageUrl(input.logoUrl.trim());
  if (!img.ok) return { ok: false, error: `Logo: ${img.error}` };

  const row: Record<string, unknown> = {
    name,
    tagline: input.tagline.trim() || null,
    description: input.description.trim() || null,
    app_url: appUrl || null,
    logo_url: img.url,
    services: input.services.split("\n").map((l) => l.trim()).filter(Boolean),
    tutorials: parseTutorials(input.tutorials),
    enabled: input.enabled,
    updated_at: new Date().toISOString(),
  };
  if (input.kind === "partner") row.url = url;

  let error;
  if (input.id) {
    ({ error } = await check.supabase.from("ecosystem_products").update(row).eq("id", input.id));
  } else {
    if (input.kind === "own") return { ok: false, error: "Built-in products already exist; edit them in the list." };
    // A new key must never collide with a built-in page key (store, services and so on).
    let key = slugify(name);
    if (!key) return { ok: false, error: "Use letters or numbers in the name." };
    if (SITE_PAGES.some((p) => p.key === key)) key = `${key}-product`;
    ({ error } = await check.supabase.from("ecosystem_products").insert({ ...row, key, kind: input.kind }));
  }
  if (error) return { ok: false, error: error.code === "23505" ? "A product with this name already exists." : error.message };

  revalidatePath("/admin/ecosystem-products");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setProductEnabled(id: string, enabled: boolean): Promise<ActionResult> {
  const check = await staffClient();
  if (!check.ok) return check;
  const { error } = await check.supabase.from("ecosystem_products").update({ enabled, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/ecosystem-products");
  revalidatePath("/", "layout");
  return { ok: true };
}
