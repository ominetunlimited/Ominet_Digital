import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { css } from "@/lib/css";
import { pageMetadata } from "@/lib/seo";
import { confirmSubscription } from "@/lib/newsletter-confirm";

export async function generateMetadata() {
  const base = await pageMetadata("Confirm your subscription", "Confirm your Ominet Digital newsletter subscription.", "/newsletter/confirm");
  return { ...base, robots: { index: false, follow: false } };
}

const DONE: Record<string, { title: string; text: string }> = {
  ok: { title: "You're subscribed.", text: "Thank you for confirming. Every newsletter includes an unsubscribe link if you ever change your mind." },
  none: { title: "Nothing to confirm.", text: "This address is already confirmed, or the link has expired. You can sign up again from the homepage." },
  invalid: { title: "That link isn't valid.", text: "Open the link from your confirmation email, or sign up again from the homepage." },
  busy: { title: "Too many attempts.", text: "Please wait a few minutes and try again." },
};

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams;
  const result = done ? DONE[done] : undefined;
  const uuid = token && /^[0-9a-f-]{36}$/i.test(token) ? token : null;
  const h1 = "font-family:var(--font-heading);font-size:clamp(26px,4vw,34px);margin:0 0 var(--space-3);";
  return (
    <div style={css("max-width:1440px;margin:0 auto;background:var(--color-bg);")}>
      <Nav />
      <main id="main" style={css("padding:var(--space-8) var(--space-6);min-height:50vh;display:flex;flex-direction:column;align-items:center;")}>
        <div style={css("max-width:560px;width:100%;")}>
          {result ? (
            <>
              <h1 style={css(h1)}>{result.title}</h1>
              <p style={css("font-size:15px;opacity:0.75;")}>{result.text}</p>
              <p style={css("margin-top:var(--space-4);")}><Link href="/">Back to the homepage</Link></p>
            </>
          ) : uuid ? (
            <>
              <h1 style={css(h1)}>Confirm your subscription</h1>
              <p style={css("font-size:15px;opacity:0.75;margin:0 0 var(--space-4);")}>One tap and you&apos;re on the list.</p>
              <form action={confirmSubscription}>
                <input type="hidden" name="token" value={uuid} />
                <button type="submit" className="btn btn-primary">Confirm my email address</button>
              </form>
            </>
          ) : (
            <>
              <h1 style={css(h1)}>That link isn&apos;t valid.</h1>
              <p style={css("font-size:15px;opacity:0.75;")}>Open the link from your confirmation email, or sign up again from the homepage.</p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
