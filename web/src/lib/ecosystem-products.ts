import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteSettings } from "@/lib/site-settings-validate";

export type ProductTutorial = { title: string; url: string };

export type EcosystemProduct = {
  id: string;
  key: string;
  kind: "own" | "partner";
  name: string;
  tagline: string;
  description: string;
  url: string;
  logoUrl: string;
  services: string[];
  tutorials: ProductTutorial[];
  enabled: boolean;
  displayOrder: number;
};

/**
 * Folds the product on/off switches into the site settings, so every existing
 * check (homepage on(), menu, footer, sitemap, page guards) follows them with
 * no change of its own. A product can only turn things off here: if either
 * this switch or the older page switch is off, the product stays hidden.
 * Any failure (table not created yet, network) leaves the settings untouched.
 */
export async function applyProductSwitches(supabase: SupabaseClient, s: SiteSettings): Promise<SiteSettings> {
  try {
    const { data, error } = await supabase.from("ecosystem_products").select("key,enabled");
    if (error || !data) return s;
    const enabled = { ...s.pages.enabled };
    for (const r of data as { key: string; enabled: boolean }[]) {
      if (r.enabled === false) enabled[r.key] = false;
    }
    const off = (k: string) => enabled[k] === false;
    return {
      ...s,
      pages: { ...s.pages, enabled },
      ecosystem: {
        ...s.ecosystem,
        profileVisible: s.ecosystem.profileVisible && !off("profile"),
        cortexaVisible: s.ecosystem.cortexaVisible && !off("cortexa-office"),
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
