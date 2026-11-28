import Link from "next/link";
import { getNeighbours, SECTION, type PageKind } from "@/lib/adjacent";

/** So no visitor is stranded: Previous and Next in the section, plus a way back to the section and to the home page. */
export default async function PageNav({ kind, slug }: { kind: PageKind; slug: string }) {
  const { previous, next } = await getNeighbours(kind, slug);
  const section = SECTION[kind];
  return (
    <nav className="page-nav" aria-label={`More in ${section.label}`}>
      <div className="page-nav-pair">
        {previous ? (
          <Link href={previous.href} className="page-nav-card" rel="prev">
            <span className="page-nav-dir">← Previous</span>
            <span className="page-nav-title">{previous.title}</span>
          </Link>
        ) : <span />}
        {next ? (
          <Link href={next.href} className="page-nav-card page-nav-next" rel="next">
            <span className="page-nav-dir">Next →</span>
            <span className="page-nav-title">{next.title}</span>
          </Link>
        ) : <span />}
      </div>
      <div className="page-nav-links">
        <Link href={section.href}>All {section.label.toLowerCase()}</Link>
        <Link href="/">Home</Link>
        <a href="#top" className="page-nav-top">Back to top</a>
      </div>
    </nav>
  );
}
