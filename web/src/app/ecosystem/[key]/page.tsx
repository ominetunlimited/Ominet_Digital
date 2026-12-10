import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import PartnersStrip from "@/components/PartnersStrip";
import ProductDetails from "@/components/ProductDetails";
import { css } from "@/lib/css";
import { pageMetadata } from "@/lib/seo";
import { getEcosystemProduct, getPartnerApps } from "@/lib/data";

type Params = { params: Promise<{ key: string }> };

// A page for any product added under Admin, Ecosystem products, with no code. It exists only while the product is live.
export async function generateMetadata({ params }: Params) {
  const { key } = await params;
  const product = await getEcosystemProduct(key);
  if (!product || product.kind !== "product") return { title: "Not found", robots: { index: false, follow: false } };
  const summary = product.tagline || product.description.slice(0, 160) || `${product.name}, part of the Ominet Digital ecosystem.`;
  return pageMetadata(product.name, summary, `/ecosystem/${key}`);
}

export default async function EcosystemProductPage({ params }: Params) {
  const { key } = await params;
  const [product, partnerApps] = await Promise.all([getEcosystemProduct(key), getPartnerApps()]);
  if (!product || product.kind !== "product") notFound();
  const others = partnerApps.filter((a) => a.url !== `/ecosystem/${key}`);
  return (
    <div style={css("max-width:1440px;margin:0 auto;background:var(--color-bg);")}>
      <Nav />
      <section style={css("padding:var(--space-8) var(--space-6);")}>
        <div style={css("font-size:11px;letter-spacing:0.1em;opacity:0.68;margin-bottom:var(--space-3);")}>ECOSYSTEM &middot; OMINET DIGITAL</div>
        <h1 style={css("font-family:var(--font-heading);font-size:clamp(36px,5vw,52px);margin:0 0 var(--space-4);")}>{product.name}</h1>
        {product.tagline && <p style={css("font-size:20px;line-height:1.5;opacity:0.85;max-width:56ch;margin:0 0 var(--space-4);")}>{product.tagline}</p>}
        {product.description && (
          <p style={css("font-size:18px;line-height:1.6;opacity:0.75;max-width:56ch;margin:0 0 var(--space-6);white-space:pre-line;")}>{product.description}</p>
        )}
        {product.appUrl && (
          <a href={product.appUrl} target="_blank" rel="noopener noreferrer">
            <button type="button" className="btn btn-primary">Visit {product.name} &#8599;</button>
          </a>
        )}
      </section>
      <ProductDetails product={product} />
      <div className="hr" />
      <PartnersStrip apps={others} />
      <Footer />
    </div>
  );
}
