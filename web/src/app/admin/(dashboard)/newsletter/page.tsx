import { css } from "@/lib/css";
import { createClient } from "@/lib/supabase/server";
import NewsletterComposer from "@/components/admin/NewsletterComposer";
import MailgunSetup from "@/components/admin/MailgunSetup";
import { hasWebhookSigningKey } from "@/lib/admin/integration-settings-actions";
import { isMailgunConfigured } from "@/lib/mailgun";
import { getMailgunStatus } from "@/lib/admin/integration-settings-actions";

export const metadata = { title: "Newsletter — Admin", robots: { index: false, follow: false } };
// Always read fresh: an admin who just saved Mailgun settings must see it reflected immediately.
export const dynamic = "force-dynamic";

export default async function AdminNewsletterPage() {
  const supabase = await createClient();
  const [{ data: subscriberData }, { data: campaignData }, mailgunReady, mailgunStatus, { data: feedbackData }] = supabase
    ? await Promise.all([
        supabase.from("newsletter_subscribers").select("email,name,status,source,subscribed_at").order("subscribed_at", { ascending: false }),
        supabase.from("newsletter_campaigns").select("id,subject,status,recipient_count,error,created_at,sent_at").order("created_at", { ascending: false }).limit(20),
        isMailgunConfigured(),
        getMailgunStatus(),
        supabase.from("newsletter_unsubscribe_feedback").select("reason,note,created_at").order("created_at", { ascending: false }).limit(200),
      ])
    : [{ data: [] }, { data: [] }, false, { error: "Supabase isn't configured yet." } as const, { data: [] }];
  const subscribers = subscriberData ?? [];
  const campaigns = campaignData ?? [];
  const feedback = feedbackData ?? [];
  const reasonLabel: Record<string, string> = { too_many: "Too many emails", not_relevant: "Not relevant", not_useful: "Not useful enough", never_signed_up: "Never signed up", one_off: "Only wanted one thing", privacy: "Privacy concern", other: "Other" };
  const reasonCounts = Object.entries(feedback.reduce<Record<string, number>>((m, f) => { m[f.reason] = (m[f.reason] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const activeCount = subscribers.filter((s) => s.status === "subscribed").length;

  return (
    <div>
      <h1 style={css("font-family:var(--font-heading);font-size:28px;margin:0 0 var(--space-2);")}>Newsletter</h1>
      <p style={css("font-size:13px;opacity:0.7;margin:0 0 var(--space-6);")}>
        {activeCount} subscribed (will receive campaigns), {subscribers.filter((s) => s.status === "pending").length} awaiting email confirmation, {subscribers.filter((s) => s.status === "contact").length} saved contacts from enquiries (never mailed by a campaign unless they opt in). Sent via Mailgun as info@ominetdigital.com.ng.
      </p>

      {"error" in mailgunStatus ? (
        !mailgunReady && (
          <p style={css("font-size:13px;background:rgba(255,111,97,0.1);color:var(--om-coral);padding:var(--space-3);border-radius:var(--radius-md);margin-bottom:var(--space-6);max-width:720px;")}>
            Mailgun isn&apos;t configured yet — ask an admin to set it up.
          </p>
        )
      ) : (
        <MailgunSetup initial={mailgunStatus} webhookKeySet={await hasWebhookSigningKey()} />
      )}

      <NewsletterComposer subscriberCount={activeCount} />

      {feedback.length > 0 && (
        <>
          <div style={css("font-size:11px;letter-spacing:0.1em;opacity:0.68;margin-bottom:var(--space-3);")}>WHY PEOPLE UNSUBSCRIBED ({feedback.length})</div>
          <ul style={css("font-size:14px;margin:0 0 var(--space-3);padding-left:18px;max-width:720px;")}>
            {reasonCounts.map(([r, n]) => <li key={r}>{reasonLabel[r] ?? r}: {n}</li>)}
          </ul>
          <ul style={css("font-size:13px;opacity:0.75;margin:0 0 var(--space-8);padding-left:18px;max-width:720px;")}>
            {feedback.filter((f) => f.note).slice(0, 10).map((f, i) => <li key={i}>&ldquo;{f.note}&rdquo; <span style={css("opacity:0.7;")}>({reasonLabel[f.reason] ?? f.reason})</span></li>)}
          </ul>
        </>
      )}

      {campaigns.length > 0 && (
        <>
          <div style={css("font-size:11px;letter-spacing:0.1em;opacity:0.68;margin-bottom:var(--space-3);")}>SENT CAMPAIGNS</div>
          <table className="table table-responsive" style={css("width:100%;max-width:720px;margin-bottom:var(--space-8);")}>
            <thead><tr><th>Subject</th><th>Status</th><th>Recipients</th><th>Sent</th></tr></thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td data-label="Subject">{c.subject}</td>
                  <td data-label="Status">
                    {c.status}
                    {c.status === "failed" && c.error && <div style={css("font-size:11px;color:var(--om-coral);")}>{c.error}</div>}
                  </td>
                  <td data-label="Recipients">{c.recipient_count}</td>
                  <td data-label="Sent">{c.sent_at ? new Date(c.sent_at).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div style={css("font-size:11px;letter-spacing:0.1em;opacity:0.68;margin-bottom:var(--space-3);")}>SUBSCRIBERS</div>
      {subscribers.length === 0 ? (
        <p style={css("font-size:14px;opacity:0.7;")}>No subscribers yet.</p>
      ) : (
        <table className="table table-responsive" style={css("width:100%;max-width:780px;")}>
          <thead><tr><th>Email</th><th>Name</th><th>Status</th><th>Source</th><th>Added</th></tr></thead>
          <tbody>
            {subscribers.map((s) => (
              <tr key={s.email}>
                <td data-label="Email">{s.email}</td>
                <td data-label="Name">{s.name ?? "—"}</td>
                <td data-label="Status">{s.status}</td>
                <td data-label="Source">{String(s.source ?? "").replace(/_/g, " ")}</td>
                <td data-label="Added">{new Date(s.subscribed_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
