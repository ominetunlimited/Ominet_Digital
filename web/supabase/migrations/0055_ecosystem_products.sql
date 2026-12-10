-- One admin record per ecosystem product (PROFILE, Cortexa Office, Omini Nfawa,
-- Media and the partner apps). The `enabled` switch here is read by
-- getSiteSettings() and folded into the existing page switches, so a product
-- that is switched off disappears from the homepage, menu, footer and sitemap
-- together. Off wins: a product shows only if this switch AND the older
-- Pages / Site settings switch are both on.
--
-- `key` matches the page key in src/lib/site-pages.ts for the site's own
-- products. The public can read every row because the site needs to know which
-- products are off; the content here is public-facing copy only.

create table if not exists ecosystem_products (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  kind text not null default 'own' check (kind in ('own', 'partner')),
  name text not null,
  tagline text,
  description text,
  url text,
  logo_url text,
  services jsonb not null default '[]'::jsonb,
  tutorials jsonb not null default '[]'::jsonb,
  enabled boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ecosystem_products_order_idx on ecosystem_products (display_order, created_at);

alter table ecosystem_products enable row level security;
drop policy if exists ecosystem_products_public_select on ecosystem_products;
create policy ecosystem_products_public_select on ecosystem_products for select using (true);
drop policy if exists ecosystem_products_staff_write on ecosystem_products;
create policy ecosystem_products_staff_write on ecosystem_products for all using (is_staff()) with check (is_staff());

-- Starting state matches the live site today: PROFILE and Cortexa Office off.
insert into ecosystem_products (key, kind, name, tagline, url, enabled, display_order) values
  ('profile', 'own', 'PROFILE', 'Professional Identity Operating System', '/profile', false, 10),
  ('cortexa-office', 'own', 'Cortexa Office', 'An emerging product and office within the Ominet Digital ecosystem', '/cortexa-office', false, 20),
  ('omini-nfawa', 'own', 'Omini Nfawa', 'Founder, writer and researcher', '/omini-nfawa', true, 30),
  ('media', 'own', 'Media', 'Video, photography and documentary work', '/media', true, 40)
on conflict (key) do nothing;
