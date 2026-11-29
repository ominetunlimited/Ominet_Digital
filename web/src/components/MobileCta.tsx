"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "omd-mobile-cta-dismissed";
// Pages where a "start a project" prompt makes sense. Everywhere else (forms, legal, admin, thank-you, content you are reading) stays clear.
const SHOW_ON = (p: string) => p === "/" || p === "/services" || p.startsWith("/services/") || p === "/about" || p === "/work" || p.startsWith("/work/");

/**
 * A slim call to action fixed to the bottom of the screen on phones only. It waits until the visitor has scrolled,
 * sits under the cookie banner, can be dismissed (remembered for the browser session), and moves the newsletter tab up while it is visible.
 */
export default function MobileCta({ enabled, label, url }: { enabled: boolean; label: string; url: string }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return typeof window !== "undefined" && sessionStorage.getItem(KEY) === "1"; } catch { return false; }
  });
  const visible = enabled && scrolled && !dismissed && SHOW_ON(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  useEffect(() => {
    const el = document.documentElement;
    if (visible) el.setAttribute("data-mobile-cta", "1"); else el.removeAttribute("data-mobile-cta");
    return () => el.removeAttribute("data-mobile-cta");
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="omd-mcta" role="region" aria-label={label}>
      <Link href={url} className="omd-mcta-go">{label}</Link>
      <button type="button" className="omd-mcta-x" aria-label="Dismiss" onClick={() => { setDismissed(true); try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ } }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  );
}
