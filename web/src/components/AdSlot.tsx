import { getSlot, pickAd } from "@/lib/ads";
import { css } from "@/lib/css";
import TrackedAd from "@/components/TrackedAd";
import AdSenseUnit from "@/components/AdSenseUnit";

/**
 * Renders nothing unless an admin has activated this slot (Admin → Advertising).
 * A slot is either AdSense or "direct": structured ads (image, headline, link)
 * that the site itself renders and labels. Raw HTML is never injected.
 */
// Side panel ads sit in their own labelled, fixed-width container with room around it, so nothing else is close enough to be clicked by mistake.
function Box({ compact, children }: { compact: boolean; children: React.ReactNode }) {
  return compact ? <div className="rail-ad" role="complementary" aria-label="Advertisement">{children}</div> : <div style={css("padding:var(--space-4) var(--space-6);")}>{children}</div>;
}

export default async function AdSlot({ slotKey, compact = false }: { slotKey: string; compact?: boolean }) {
  const slot = await getSlot(slotKey);
  if (!slot) return null;

  if (slot.provider === "adsense") {
    if (!slot.adClient || !slot.adSlot) return null;
    return <Box compact={compact}><AdSenseUnit adClient={slot.adClient} adSlot={slot.adSlot} variant={compact ? "rail" : "wide"} /></Box>;
  }

  const ad = await pickAd(slotKey);
  if (!ad) return null;
  return <Box compact={compact}><TrackedAd adId={ad.id} ad={ad} /></Box>;
}
