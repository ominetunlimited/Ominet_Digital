import { css } from "@/lib/css";
import { listEcosystemProducts } from "@/lib/admin/ecosystem-products-actions";
import EcosystemProductsManager from "@/components/admin/EcosystemProductsManager";

export const metadata = { title: "Ecosystem products — Admin", robots: { index: false, follow: false } };

export default async function EcosystemProductsPage() {
  const products = await listEcosystemProducts();
  return (
    <div>
      <h1 style={css("font-family:var(--font-heading);font-size:28px;margin:0 0 var(--space-2);")}>Ecosystem products</h1>
      <p style={css("font-size:14px;opacity:0.7;margin:0 0 var(--space-6);max-width:640px;")}>
        One record for each product: its description, logo, services, tutorials and app address, and its own Go live switch. Going live shows the product
        on the homepage, menu, footer and sitemap together, and taking it offline hides it everywhere. This switch is the only control; the older Pages and
        Site settings switches no longer decide these products. To add another product, use the form below the list: &ldquo;Product with its own page&rdquo;
        creates a page for it automatically, and &ldquo;Partner link&rdquo; adds an external link to the Partners &amp; Services strip.
      </p>
      <EcosystemProductsManager initial={products} />
    </div>
  );
}
