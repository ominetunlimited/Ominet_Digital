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
        One record for each product: its link, description, logo, services and tutorials, and an on/off switch. Switching a product off hides it from the
        homepage, menu, footer and sitemap together. A product shows only when this switch and its older Pages or Site settings switch are both on.
      </p>
      <EcosystemProductsManager initial={products} />
    </div>
  );
}
