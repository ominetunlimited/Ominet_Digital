import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteSettings } from "@/lib/site-settings-validate";

export type ProductTutorial = { title: string; url: string };

export type EcosystemProduct = {
  id: string;
  key: string;
  kind: "own" | "partner" | "product";
  name: string;
  tagline: string;
  description: string;
  url: string;
  /** The product's own app, opened by its Explore / Visit buttons. */
  appUrl: string;
  logoUrl: string;
  services: string[];
  tutorials: ProductTutorial[];
  enabled: boolean;
  displayOrder: number;
};

/**
 * Folds each built-in product's Go live switch into the site settings, so every
 * existing check (homepage on(), menu, footer, sitemap, page guards) follows it
 * with no change of its own. For a built-in product (kind "own") this switch is
 * the only control: it overrides the older Pages and Site settings switches in
 * both directions. Partner and added products never touch page switches.
 * Any failure (table missing, network) leaves the settings untouched.
 */
export async function applyProductSwitches(supabase: SupabaseClient, s: SiteSettings): Promise<SiteSettings> {
  try {
    const { data, error } = await supabase.from("ecosystem_products").select("key,enabled").eq("kind", "own");
    if (error || !data) return s;
    const enabled = { ...s.pages.enabled };
    const live = new Map<string, boolean>();
    for (const r of data as { key: string; enabled: boolean }[]) {
      enabled[r.key] = r.enabled !== false;
      live.set(r.key, r.enabled !== false);
    }
    return {
      ...s,
      pages: { ...s.pages, enabled },
      ecosystem: {
        ...s.ecosystem,
        profileVisible: live.has("profile") ? (live.get("profile") as boolean) : s.ecosystem.profileVisible,
        cortexaVisible: live.has("cortexa-office") ? (live.get("cortexa-office") as boolean) : s.ecosystem.cortexaVisible,
      },
    };
  } catch {
    return s;
  }
}

/** Lines of "Title | https://address" from the admin textarea. */
export function parseTutorials(text: string): ProductTutorial[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [title, ...rest] = l.split("|");
      return { title: title.trim(), url: rest.join("|").trim() };
    })
    .filter((t) => t.title && /^https?:\/\//i.test(t.url));
}
