-- Each product gets its own editable app address (opened by its Explore / Visit
-- buttons), and a third kind: "product" is a product added from the admin that
-- gets its own page at /ecosystem/<key> automatically. "own" stays for the
-- site's built-in pages and "partner" for external links.
alter table ecosystem_products add column if not exists app_url text;

alter table ecosystem_products drop constraint if exists ecosystem_products_kind_check;
alter table ecosystem_products add constraint ecosystem_products_kind_check check (kind in ('own', 'partner', 'product'));
