import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { css } from "@/lib/css";
import { pageMetadata } from "@/lib/seo";
import { confirmUnsubscribe, requestUnsubscribeLink } from "@/lib/newsletter-unsubscribe";

export async function generateMetadata() {
  const base = await pageMetadata("Unsubscribe", "Unsubscribe from the Ominet Digital newsletter.", "/unsubscribe");
  return { ...base, robots: { index: false, follow: false } };
}

const REASONS: { value: string; label: string }[] = [
  { value: "too_many", label: "I receive too many emails" },
  { value: "not_relevant", label: "The topics are not relevant to me" },
  { value: "not_useful", label: "The content is not useful or interesting enough" },
  { value: "never_signed_up", label: "I never signed up for this" },
  { value: "one_off", label: "I only wanted one thing (a download, an answer) and I'm done" },
  { value: "privacy", label: "I have a privacy concern" },
  { value: "other", label: "Another reason" },
];

const DONE: Record<string, { title: string; text: string }> = {
  ok: { title: "You have been unsubscribed.", text: "Thank you for telling us. You will not get any more newsletters. You can resubscribe any time from the homepage." },
  none: { title: "You are not currently subscribed.", text: "This address is already off the list, or the link has been used." },
  invalid: { title: "That link isn't valid.", text: "Use the link from the newsletter, or request a new one below." },
  sent: { title: "Check your inbox.", text: "If that address is on our list, we have sent it a link to finish unsubscribing. Nothing changes until you open it." },
  badEmail: { title: "Enter a valid email address.", text: "Then we can send you a link." },
  busy: { title: "Too many attempts.", text: "Please wait a few minutes and try again." },
};

const card = "max-width:560px;width:100%;text-align:left;";
const label = "display:flex;gap:10px;align-items:flex-start;padding:10px 0;font-size:15px;cursor:pointer;";
const input = "width:100%;padding:12px 14px;border-radius:var(--radius-md);border:1px solid var(--color-border, rgba(128,128,128,.4));background:var(--color-bg);color:var(--color-text);font:inherit;";
const btn = "padding:12px 22px;border-radius:var(--radius-md);border:0;background:var(--color-text);color:var(--color-bg);font:inherit;font-weight:600;cursor:pointer;";

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams;
  const result = done ? DONE[done] : undefined;
  const uuid = token && /^[0-9a-f-]{36}$/i.test(token) ? token : null;

  return (
    <div style={css("max-width:1440px;margin:0 auto;background:var(--color-bg);")}>
      <Nav />
      <main id="main" style={css("padding:var(--space-8) var(--space-6);min-height:50vh;display:flex;flex-direction:column;align-items:center;")}>
        <div style={css(card)}>
          {result ? (
            <>
              <h1 style={css("font-family:var(--font-heading);font-size:clamp(26px,4vw,34px);margin:0 0 var(--space-3);")}>{result.title}</h1>
              <p style={css("font-size:15px;opacity:0.75;")}>{result.text}</p>
              {(done === "invalid" || done === "badEmail") && <RequestLink />}
              {done === "ok" && <p style={css("margin-top:var(--space-4);")}><Link href="/">Back to the homepage</Link></p>}
            </>
          ) : uuid ? (
            <>
              <h1 style={css("font-family:var(--font-heading);font-size:clamp(26px,4vw,34px);margin:0 0 var(--space-2);")}>Sorry to see you go</h1>
              <p style={css("font-size:15px;opacity:0.75;margin:0 0 var(--space-4);")}>Tell us why, if you like. It helps us send better mail. Nothing is unsubscribed until you press the button.</p>
              <form action={confirmUnsubscribe}>
                <input type="hidden" name="token" value={uuid} />
                <fieldset style={css("border:0;padding:0;margin:0 0 var(--space-3);")}>
                  <legend style={css("font-size:13px;opacity:0.6;margin-bottom:4px;")}>Why are you leaving? (optional)</legend>
                  {REASONS.map((r) => (
                    <label key={r.value} style={css(label)}>
                      <input type="radio" name="reason" value={r.value} style={css("margin-top:4px;")} />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </fieldset>
                <label htmlFor="note" style={css("display:block;font-size:13px;opacity:0.6;margin-bottom:4px;")}>Anything else? (optional, up to 500 characters)</label>
                <textarea id="note" name="note" maxLength={500} rows={3} style={css(input + "margin-bottom:var(--space-4);")} />
                <div style={css("display:flex;gap:var(--space-4);align-items:center;flex-wrap:wrap;")}>
                  <button type="submit" style={css(btn)}>Unsubscribe me</button>
                  <Link href="/">Keep me subscribed</Link>
                </div>
              </form>
            </>
          ) : (
            <>
              <h1 style={css("font-family:var(--font-heading);font-size:clamp(26px,4vw,34px);margin:0 0 var(--space-3);")}>Unsubscribe from the newsletter</h1>
              <p style={css("font-size:15px;opacity:0.75;")}>Every newsletter has an unsubscribe link at the bottom. If you can&apos;t find it, enter your email and we will send you a fresh link.</p>
              <RequestLink />
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function RequestLink() {
  return (
    <form action={requestUnsubscribeLink} style={css("margin-top:var(--space-4);")}>
      <label htmlFor="email" style={css("display:block;font-size:13px;opacity:0.6;margin-bottom:4px;")}>Your email address</label>
      <input id="email" name="email" type="email" required autoComplete="email" maxLength={254} style={css(input + "margin-bottom:var(--space-3);")} />
      <button type="submit" style={css(btn)}>Send me the link</button>
    </form>
  );
}
