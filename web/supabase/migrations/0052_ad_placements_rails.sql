-- Two switched-off ad positions for the desktop side panels. Nothing shows until configured and activated in Admin, Advertising.
insert into public.ad_placements (slot_key, label, provider, active)
select v.slot_key, v.label, 'adsense', false
from (values ('rail_left', 'Side panel, left (wide screens)'), ('rail_right', 'Side panel, right (wide screens)')) as v(slot_key, label)
where not exists (select 1 from public.ad_placements p where p.slot_key = v.slot_key);
