import type { Metadata } from "next";
import { assertPageEnabled } from "@/lib/page-guard";

// Internal search results are not worth indexing and every query is a new URL.
export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

// Admin → Pages can switch this section off; it then answers 404.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await assertPageEnabled("search");
  return children;
}
