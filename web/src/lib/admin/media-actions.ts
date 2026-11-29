"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/guard";
import { validateDestination } from "@/lib/ad-validate";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type ActionResult = { ok: true; url?: string } | { ok: false; error: string };

export async function uploadMedia(formData: FormData): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { ok: false, error: auth.error };
  const supabase = auth.supabase;
  const user = { id: auth.userId };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { ok: false, error: "Choose a file first." };

  const ext = file.name.split(".").pop() || "bin";
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage.from("media").upload(path, file, {
    contentType: file.type || undefined,
  });
  if (uploadError) return { ok: false, error: uploadError.message };

  const { data: urlData } = supabase.storage.from("media").getPublicUrl(path);

  const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "audio" : file.type.startsWith("image/") ? "image" : "document";

  const { error: insertError } = await supabase.from("media_assets").insert({
    storage_path: path,
    url: urlData.publicUrl,
    kind,
    title: file.name,
    uploaded_by: user.id,
  });
  if (insertError) return { ok: false, error: insertError.message };

  revalidatePath("/admin/media");
  return { ok: true, url: urlData.publicUrl };
}

/** Edits an asset's own metadata (title/alt text/caption/Studio+Photography display) — never touches the file itself. */
export async function updateMediaAsset(
  id: string,
  patch: {
    title: string;
    alt_text: string;
    caption: string;
    attribution: string;
    attribution_url: string;
    allow_download: boolean;
    show_on_studio: boolean;
    show_on_photography: boolean;
    show_on_hero: boolean;
    display_order: number;
  }
): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { ok: false, error: auth.error };
  const supabase = auth.supabase;

  const title = patch.title.trim().slice(0, 200);
  const altText = patch.alt_text.trim().slice(0, 300);
  const caption = patch.caption.trim().slice(0, 500);
  const attribution = patch.attribution.trim().slice(0, 200);
  const attributionUrlText = patch.attribution_url.trim();
  let attributionUrl: string | null = null;
  if (attributionUrlText) {
    const checked = validateDestination(attributionUrlText);
    if (!checked.ok || checked.url.startsWith("/")) return { ok: false, error: `Attribution link: ${checked.ok ? "enter the full https:// address." : checked.error}` };
    attributionUrl = checked.url;
  }

  const row: Record<string, unknown> = {
    title: title || null,
    alt_text: altText || null,
    caption: caption || null,
    attribution: attribution || null,
    attribution_url: attributionUrl,
    allow_download: patch.allow_download,
    show_on_studio: patch.show_on_studio,
    show_on_photography: patch.show_on_photography,
    show_on_hero: patch.show_on_hero,
    display_order: Number.isFinite(patch.display_order) ? patch.display_order : 0,
  };

  let { error } = await supabase.from("media_assets").update(row).eq("id", id);
  // PGRST204 = PostgREST couldn't find that column in its schema cache (its
  // own pre-flight check on a write payload); 42703 is the raw Postgres
  // "undefined column" error. show_on_photography (0027) or
  // show_on_hero/attribution_url (0029) may not be applied to this project
  // yet — retry progressively without them so the rest still saves.
  if (error?.code === "42703" || error?.code === "PGRST204") {
    delete row.show_on_hero;
    delete row.attribution_url;
    ({ error } = await supabase.from("media_assets").update(row).eq("id", id));
  }
  if (error?.code === "42703" || error?.code === "PGRST204") {
    delete row.show_on_photography;
    ({ error } = await supabase.from("media_assets").update(row).eq("id", id));
  }
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/media");
  revalidatePath("/ominet-digital");
  revalidatePath("/media");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteMedia(id: string, storagePath: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { ok: false, error: auth.error };
  const supabase = auth.supabase;

  await supabase.storage.from("media").remove([storagePath]);
  const { error } = await supabase.from("media_assets").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/media");
  return { ok: true };
}


// ---- Importing pictures that arrive inside pasted text -------------------------------------------------------------

function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (isIP(v4) === 4) {
    const [a, b] = v4.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  const l = ip.toLowerCase();
  if (l.startsWith("::ffff:")) return true; // IPv4 hidden inside IPv6: refuse rather than parse
  return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe8") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb");
}

async function assertPublicHttp(raw: string): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Only web addresses can be imported.");
  if (u.username || u.password) throw new Error("That address is not allowed.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("That address is not allowed.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) throw new Error("That address is not allowed.");
  return u;
}

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

/**
 * Copies a picture from a web address into the media library, for text pasted from a web page or document.
 * Staff only. Refuses private or internal addresses, follows at most three redirects (each checked again), accepts only
 * JPEG, PNG, WebP, GIF or AVIF up to 10 MB (no SVG), and records the source address on the asset so its origin is on file.
 * Only import pictures you have the right to use.
 */
export async function importRemoteImage(src: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { ok: false, error: auth.error };
  try {
    let url = await assertPublicHttp(String(src).slice(0, 2000));
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(12000), headers: { accept: "image/*", "user-agent": "OminetDigital-ImageImport/1.0" } });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        if (hop === 3) return { ok: false, error: "Too many redirects." };
        url = await assertPublicHttp(new URL(res.headers.get("location")!, url).toString());
        continue;
      }
      break;
    }
    if (!res || !res.ok || !res.body) return { ok: false, error: `The picture could not be fetched (${res?.status ?? "no answer"}).` };
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const ext = IMAGE_TYPES[type];
    if (!ext) return { ok: false, error: "That address is not a JPEG, PNG, WebP, GIF or AVIF picture." };
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > MAX_IMPORT_BYTES) return { ok: false, error: "The picture is larger than 10 MB." };
      chunks.push(chunk);
    }
    const name = decodeURIComponent(url.pathname.split("/").pop() || "pasted-image").replace(/\.[a-z0-9]+$/i, "").slice(0, 80) || "pasted-image";
    const fd = new FormData();
    fd.set("file", new File([Buffer.concat(chunks)], `${name}.${ext}`, { type }));
    const saved = await uploadMedia(fd);
    if (saved.ok && saved.url) await auth.supabase.from("media_assets").update({ attribution_url: url.toString().slice(0, 500) }).eq("url", saved.url);
    return saved;
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message.length < 80 ? e.message : "The picture could not be fetched." };
  }
}
