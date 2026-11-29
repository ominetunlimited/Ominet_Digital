"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Shows the Ominet logo while a link to another page is still loading.
 *
 * This is deliberately not a `loading.tsx`: a root loading boundary makes the server start streaming
 * with HTTP 200 before a page can say "not found", so every missing address would be a soft 404.
 * Here the server responses stay exactly as they were (a missing page is a real 404); the logo is
 * only a client-side hint, shown after 200 ms so quick navigations never flash it.
 */
export default function RouteLoader() {
  const pathname = usePathname();
  const [pendingFrom, setPendingFrom] = useState<string | null>(null);
  const current = useRef(pathname);

  useEffect(() => {
    current.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let show: number | undefined;
    let stop: number | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      const from = current.current;
      window.clearTimeout(show);
      window.clearTimeout(stop);
      show = window.setTimeout(() => {
        // Only show if the visitor is still on the old page; a fast navigation has already moved on.
        if (current.current === from) setPendingFrom(from);
      }, 200);
      stop = window.setTimeout(() => setPendingFrom(null), 8000);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      window.clearTimeout(show);
      window.clearTimeout(stop);
    };
  }, []);

  if (pendingFrom === null || pendingFrom !== pathname) return null;
  return (
    <div className="omd-route-loader" role="status" aria-live="polite" aria-label="Loading">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/ominet-digital-logo.svg" alt="" width={88} height={85} decoding="async" />
    </div>
  );
}
