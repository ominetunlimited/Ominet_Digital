"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { rateLimit, actionKey } from "@/lib/rate-limit";
import { queueAlert, adminLink } from "@/lib/notify/telegram";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Runs when the visitor presses the button on the confirm page, so mail scanners that only open the link do not confirm anyone. */
export async function confirmSubscription(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!UUID.test(token)) redirect("/newsletter/confirm?done=invalid");
  if (!rateLimit(await actionKey("newsletter-confirm"), 10, 10 * 60_000).ok) redirect("/newsletter/confirm?done=busy");
  const supabase = await createClient();
  let ok = false;
  if (supabase) {
    const { data } = await supabase.rpc("confirm_newsletter", { token });
    ok = data === true;
    if (ok) {
      await supabase.from("analytics_events").insert({ event_type: "signup", metadata: { kind: "newsletter" } });
      queueAlert("newsletter", "New newsletter subscriber", [], { link: adminLink("/admin/newsletter") });
    }
  }
  redirect(`/newsletter/confirm?done=${ok ? "ok" : "none"}`);
}
