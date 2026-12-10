"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/guard";
import { slugify } from "@/lib/slug";
import { validateImageUrl } from "@/lib/ad-validate";
import { parseTutorials, type EcosystemProduct } from "@/lib/ecosystem-products";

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
    .select("id,key,kind,name,tagline,description,url,logo_url,services,tutorials,enabled,display_order")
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
    logoUrl: r.logo_url ?? "",
    services: Array.isArray(r.services) ? r.services : [],
    tutorials: Array.isArray(r.tutorials) ? r.tutorials : [],
    enabled: r.enabled,
    displayOrder: r.display_order,
  }));
}

export type ProductInput = {
  id?: string;
  name: string;
  tagline: string;
  description: string;
  url: string;
  logoUrl: string;
  services: string; // one per line
  tutorials: string; // "Title | https://address" per line
  enabled: boolean;
};

export async function saveEcosystemProduct(input: ProductInput): Promise<ActionResult> {
  const check = await staffClient();
  if (!check.ok) return check;
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Enter a name." };
  const url = input.url.trim();
  if (url && !/^(https?:\/\/|\/)/i.test(url)) return { ok: false, error: "Use a full https:// address, or a site path such as /profile." };
  const img = validateImageUrl(input.logoUrl.trim());
  if (!img.ok) return { ok: false, error: `Logo: ${img.error}` };

  const row = {
    name,
    tagline: input.tagline.trim() || null,
    description: input.description.trim() || null,
    url: url || null,
    logo_url: img.url,
    services: input.services.split("\n").map((l) => l.trim()).filter(Boolean),
    tutorials: parseTutorials(input.tutorials),
    enabled: input.enabled,
    updated_at: new Date().toISOString(),
  };

  const { error } = input.id
    ? await check.supabase.from("ecosystem_products").update(row).eq("id", input.id)
    : await check.supabase.from("ecosystem_products").insert({ ...row, key: slugify(name), kind: "partner" });
  if (error) return { ok: false, error: error.message };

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
