import { css } from "@/lib/css";
import { createClient } from "@/lib/supabase/server";
import SidePanelsManager from "@/components/admin/SidePanelsManager";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "Side panels — Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SidePanelsPage() {
  const supabase = await createClient();
  const { data: isAdmin } = supabase ? await supabase.rpc("is_admin") : { data: false };
  const h1 = css("font-family:var(--font-heading);font-size:28px;margin:0 0 var(--space-2);");
  if (!isAdmin) {
    return (
      <div>
        <h1 style={h1}>Side panels</h1>
        <p style={css("font-size:14px;opacity:0.7;")}>Only admins can change the side panels.</p>
      </div>
    );
  }
  const { rails, social } = await getSiteSettings();
  const channelsOn = social.filter((s) => s.enabled && s.url).length;
  return (
    <div>
      <h1 style={h1}>Side panels</h1>
      <p style={css("font-size:13px;opacity:0.7;margin:0 0 var(--space-6);max-width:68ch;")}>
        The empty space on each side of blog posts and articles, on desktop screens 1280 px wide and above. Phones and tablets never show these panels.
        Choose what goes on each side and in what order, and add your own cards for books, affiliate items, adverts and offers.
      </p>
      <SidePanelsManager initial={rails} channelsOn={channelsOn} />
    </div>
  );
}
