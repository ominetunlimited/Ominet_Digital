"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit, actionKey } from "@/lib/rate-limit";
import { sendTransactional } from "@/lib/mailgun";
import { SITE_URL } from "@/lib/seo";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Confirms an unsubscribe. Nothing changes until this runs, so mail scanners that open links cannot unsubscribe anyone. */
export async function confirmUnsubscribe(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const reason = String(formData.get("reason") ?? "other");
  const note = String(formData.get("note") ?? "").slice(0, 500);
  if (!UUID.test(token)) redirect("/unsubscribe?done=invalid");
  if (!rateLimit(await actionKey("unsubscribe"), 10, 10 * 60_000).ok) redirect(`/unsubscribe?token=${token}&done=busy`);
  const supabase = await createClient();
  let ok = false;
  if (supabase) {
    const { data } = await supabase.rpc("unsubscribe_newsletter_with_reason", { token, reason, note });
    ok = data === true;
  }
  redirect(`/unsubscribe?done=${ok ? "ok" : "none"}`);
}

/** For visitors who no longer have an email: sends their own link to the address, and answers the same whether or not it is on the list. */
export async function requestUnsubscribeLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@") || email.length > 254) redirect("/unsubscribe?done=badEmail");
  if (!rateLimit(await actionKey("unsubscribe-link"), 3, 10 * 60_000).ok) redirect("/unsubscribe?done=busy");
  try {
    const admin = createAdminClient();
    const { data } = await admin!.from("newsletter_subscribers").select("unsubscribe_token").eq("email", email).eq("status", "subscribed").maybeSingle();
    if (data?.unsubscribe_token) {
      const url = `${SITE_URL}/unsubscribe?token=${data.unsubscribe_token}`;
      await sendTransactional({
        to: email,
        subject: "Your Ominet Digital unsubscribe link",
        html: `<p>You asked to unsubscribe from the Ominet Digital newsletter.</p><p><a href="${url}">Continue to unsubscribe</a></p><p>If this was not you, ignore this email and nothing will change.</p>`,
        text: `You asked to unsubscribe from the Ominet Digital newsletter.\n\nContinue: ${url}\n\nIf this was not you, ignore this email and nothing will change.`,
      });
    }
  } catch { /* same answer either way */ }
  redirect("/unsubscribe?done=sent");
}
