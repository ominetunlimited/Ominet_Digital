import { css } from "@/lib/css";
import type { EcosystemProduct } from "@/lib/ecosystem-products";

/**
 * Logo, services and tutorials for one ecosystem product, edited under
 * Admin, Ecosystem products. Renders nothing until at least one of them has
 * been filled in, so a page looks as it did before until content is added.
 */
export default function ProductDetails({ product }: { product: EcosystemProduct | null }) {
  if (!product) return null;
  const { logoUrl, services, tutorials, name } = product;
  if (!logoUrl && services.length === 0 && tutorials.length === 0) return null;
  return (
    <>
      <div className="hr" />
      <section style={css("padding:var(--space-8) var(--space-6);")}>
        <div style={css("display:flex;align-items:center;gap:var(--space-4);margin-bottom:var(--space-5);")}>
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={`${name} logo`} loading="lazy" decoding="async" style={css("width:56px;height:56px;object-fit:contain;flex:none;")} />
          )}
          <h2 style={css("font-family:var(--font-heading);font-size:24px;margin:0;")}>{name}</h2>
        </div>
        <div style={css("display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:var(--space-4);")}>
          {services.length > 0 && (
            <div className="card">
              <div className="card-kicker">SERVICES</div>
              <ul style={css("margin:0;padding-left:1.1em;font-size:14px;line-height:1.7;")}>
                {services.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {tutorials.length > 0 && (
            <div className="card">
              <div className="card-kicker">TUTORIALS</div>
              <ul style={css("margin:0;padding-left:1.1em;font-size:14px;line-height:1.7;")}>
                {tutorials.map((t) => (
                  <li key={t.url}>
                    <a href={t.url} target="_blank" rel="noopener noreferrer">{t.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
