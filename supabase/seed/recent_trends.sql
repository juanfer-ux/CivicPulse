-- Demo trends (owner, 2026-11-30): every locality showed "below usual", because the older seeds are weeks older than the
-- newest demo reports. This adds synthetic reports in the last 30 days to the six busiest localities, so some rise, some
-- hold and some fall: by rank 1 to 6, the last 30 days against the 30 before = +40 %, -5 %, -30 %, +35 %, +5 %, -30 %.
-- Each new report copies a synthetic one of the same locality that belongs to no recurrence (same street, type, hour).
-- Run in the Supabase SQL editor. Re-runnable; one transaction. It changes the counts the whole platform shows.
-- Undo:  delete from public.incidents where evidence_metadata ->> 'dataset' = 'trend_demo_v1';
begin;

delete from public.incidents where evidence_metadata ->> 'dataset' = 'trend_demo_v1';

create temp table _vis on commit drop as
select i.* from public.incidents i
where not exists (select 1 from public.hidden_incidents h where h.incident_id = i.id);

-- the dashboard's own counting: 30-day windows back from the newest report
create temp table _plan on commit drop as
with e as (select max(occurred_at) as end_at from _vis),
top as (
  select v.locality_code, e.end_at,
         row_number() over (order by count(*) desc, v.locality_code) as place,
         count(*) filter (where e.end_at - v.occurred_at < interval '30 days') as recent_n,
         count(*) filter (where e.end_at - v.occurred_at >= interval '30 days'
                            and e.end_at - v.occurred_at < interval '60 days') as before_n
  from _vis v cross join e
  group by v.locality_code, e.end_at
)
select top.*, (array[1.40, 0.95, 0.70, 1.35, 1.05, 0.70])[place::int] as ratio from top where place <= 6;

create temp table _pool on commit drop as
select v.id, v.locality_code,
       row_number() over (partition by v.locality_code order by md5(v.id::text)) - 1 as k,
       count(*) over (partition by v.locality_code) as m
from _vis v
where v.is_synthetic and v.status <> 'duplicate'
  and coalesce(v.evidence_metadata ->> 'dataset', '') <> 'narrow_street_v1'
  and not exists (select 1 from public.incident_links l where l.incident_id = v.id and l.problem_id is not null);

create temp table _new on commit drop as
select gen_random_uuid() as id, s.id as src, p.end_at, p.ratio, g,
       row_number() over (order by p.place, g) as seq
from _plan p
cross join lateral generate_series(1, greatest(0, round(p.before_n * p.ratio)::int - p.recent_n::int)) as g
join _pool s on s.locality_code = p.locality_code and s.k = (g - 1) % s.m;

insert into public.incidents (id, reference, category, title, description, locality_code, lat, lng, location_description,
  occurred_at, reported_at, vehicle_type, license_plate, obstruction_subtype, subtype, evidence_metadata,
  ai_classification, ai_confidence, uncertainty_flags, validation_status, status, is_synthetic)
select n.id, case i.category when 'parking' then 'CP-' else 'CD-' end || (90000 + n.seq), i.category, i.title, i.description,
       i.locality_code,
       i.lat + (abs(hashtext(n.seq::text)) % 100 - 50) / 1000000.0, i.lng + (abs(hashtext(n.src::text || n.seq)) % 100 - 50) / 1000000.0,
       i.location_description, t.ts, t.ts + (i.reported_at - i.occurred_at),
       i.vehicle_type, i.license_plate, i.obstruction_subtype, i.subtype,
       (i.evidence_metadata - 'seed_truth') || jsonb_build_object('dataset', 'trend_demo_v1'),
       i.ai_classification, i.ai_confidence, i.uncertainty_flags,
       case when n.seq % 3 = 2 then 'human_validated' else 'pending' end,
       (array['received', 'under_review', 'validated'])[1 + n.seq % 3]::public.incident_status, true
from _new n
join public.incidents i on i.id = n.src
cross join lateral (select (abs(hashtext(n.src::text || ':' || n.g)) % 10000) / 10000.0 as u) r
-- 1 to 29 days before the newest report, at the copied report's hour; a rising locality leans to the recent days
cross join lateral (select (((n.end_at at time zone 'America/Bogota')::date
    - (1 + floor(28.999 * case when n.ratio > 1.2 then r.u * r.u else r.u end))::int)
    + (i.occurred_at at time zone 'America/Bogota')::time) at time zone 'America/Bogota' as ts) t;

insert into public.incident_media (incident_id, kind, duration_seconds)
select n.id, m.kind, m.duration_seconds from _new n join public.incident_media m on m.incident_id = n.src;

commit;

-- What the Stat Cards will count, busiest first.
with v as (select i.* from public.incidents i where not exists (select 1 from public.hidden_incidents h where h.incident_id = i.id)),
e as (select max(occurred_at) as end_at from v)
select l.name, count(*) as reports,
       count(*) filter (where e.end_at - v.occurred_at < interval '30 days') as last_30_days,
       count(*) filter (where e.end_at - v.occurred_at >= interval '30 days' and e.end_at - v.occurred_at < interval '60 days') as the_30_before,
       count(*) filter (where v.evidence_metadata ->> 'dataset' = 'trend_demo_v1') as added
from v cross join e join public.localities l on l.code = v.locality_code
group by l.name order by reports desc limit 6;
