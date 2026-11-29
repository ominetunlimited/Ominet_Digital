"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/env";
import { rateLimit, actionKey } from "@/lib/rate-limit";
import { sendTransactional } from "@/lib/mailgun";
import { SITE_URL } from "@/lib/seo";

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

/**
 * Double opt-in. A signup is stored as "pending" and the address is emailed a confirmation link; only confirming makes it "subscribed"
 * (campaigns go to "subscribed" only). This stops people being added by someone else and keeps the list clean.
 * If the confirmation email cannot be sent, a new signup is removed and the visitor is told, rather than left pending forever.
 */
export async function subscribeToNewsletter(email: string): Promise<ActionResult> {
  const e = (email ?? "").trim().toLowerCase();
  if (!e || !e.includes("@") || e.length > 254) return { ok: false, error: "Enter a valid email." };
  if (!rateLimit(await actionKey("newsletter"), 5, 10 * 60_000).ok) return { ok: false, error: "Too many attempts. Please try again shortly." };
  if (!supabaseConfigured) return { ok: false, error: "Newsletter signup isn't configured yet." };
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Newsletter signup isn't available right now." };

  const { data: existing } = await admin.from("newsletter_subscribers").select("id,status,unsubscribe_token").eq("email", e).maybeSingle();
  if (existing?.status === "subscribed") return { ok: true, message: "You're already subscribed." };

  let token = existing?.unsubscribe_token as string | undefined;
  let newId: string | null = null;
  if (existing) {
    // Pending, unsubscribed or a saved enquiry contact: a deliberate signup restarts the confirmation.
    const { error } = await admin.from("newsletter_subscribers").update({ status: "pending" }).eq("id", existing.id);
    if (error) return { ok: false, error: "Something went wrong. Please try again." };
  } else {
    const { data, error } = await admin.from("newsletter_subscribers").insert({ email: e, status: "pending" }).select("id,unsubscribe_token").single();
    if (error || !data) return { ok: false, error: "Something went wrong. Please try again." };
    token = data.unsubscribe_token as string;
    newId = data.id as string;
  }

  const url = `${SITE_URL}/newsletter/confirm?token=${token}`;
  const sent = await sendTransactional({
    to: e,
    subject: "Confirm your Ominet Digital newsletter signup",
    html: `<p>Thanks for signing up to the Ominet Digital newsletter.</p><p><a href="${url}">Confirm my email address</a></p><p>If you did not sign up, ignore this email and you will not be added.</p>`,
    text: `Thanks for signing up to the Ominet Digital newsletter.\n\nConfirm your email address: ${url}\n\nIf you did not sign up, ignore this email and you will not be added.`,
  });
  if (!sent.ok) {
    if (newId) await admin.from("newsletter_subscribers").delete().eq("id", newId);
    return { ok: false, error: "We couldn't send the confirmation email just now. Please try again in a few minutes." };
  }
  return { ok: true, message: "Almost done. Check your inbox and tap the confirmation link." };
}
