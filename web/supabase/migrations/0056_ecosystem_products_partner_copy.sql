-- Copies the partner entries from ecosystem_apps into ecosystem_products so the
-- Partners & Services strip reads from the one products table. A public app
-- becomes an enabled product, a private one a switched-off product. The old
-- ecosystem_apps table is left in place as a fallback. Safe to run twice.
insert into ecosystem_products (key, kind, name, description, url, logo_url, enabled, display_order)
select
  case title when 'Inventra' then 'inventra' when 'Royalmancloud' then 'royalmancloud' when 'Wealthorabet' then 'wealthorabet' else slug end,
  'partner', title, description, url, image_url, (visibility = 'public'),
  case title when 'Inventra' then 100 when 'Royalmancloud' then 110 when 'Wealthorabet' then 120 else 200 end
from ecosystem_apps
on conflict (key) do nothing;
