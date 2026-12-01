-- Demo trim (owner, 2026-11-30): hides another 15 % of the approved (blue) reports: 54 of the 362 shown.
-- Only reports older than 60 days that belong to no recurrence, so no recurrence and no Stat Card trend changes.
-- Run once in the Supabase SQL editor, after hide_approved.sql and recent_trends.sql. Nothing is deleted.
-- Show them again:  delete from public.hidden_incidents where reason = 'demo: another 15 % of approved';
do $$
declare
  v_reason constant text := 'demo: another 15 % of approved';
  v_blue int;
  v_n int;
  v_end timestamptz;
begin
  if exists (select 1 from public.hidden_incidents where reason = v_reason) then raise notice 'Already hidden'; return; end if;
  select count(*) filter (where i.status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved')),
         max(i.occurred_at)
    into v_blue, v_end
  from public.incidents i where not exists (select 1 from public.hidden_incidents h where h.incident_id = i.id);
  if v_blue <> 362 then raise exception 'Expected 362 approved reports shown, found %: nothing hidden', v_blue; end if;

  insert into public.hidden_incidents (incident_id, reason)
  select i.id, v_reason from public.incidents i
  where i.status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved') and i.is_synthetic
    and v_end - i.occurred_at >= interval '60 days'
    and not exists (select 1 from public.hidden_incidents h where h.incident_id = i.id)
    and not exists (select 1 from public.incident_links l where l.incident_id = i.id and l.problem_id is not null)
  order by md5(i.reference || v_reason) -- spread by a hash of the reference
  limit round(v_blue * 0.15);
  get diagnostics v_n = row_count;
  if v_n <> 54 then raise exception 'Expected 54 reports to hide, found %: nothing hidden', v_n; end if;
end $$;

with v as (select i.* from public.incidents i where not exists (select 1 from public.hidden_incidents h where h.incident_id = i.id)),
e as (select max(occurred_at) as end_at from v)
select l.name, count(*) as reports,
       count(*) filter (where e.end_at - v.occurred_at < interval '30 days') as last_30_days,
       count(*) filter (where e.end_at - v.occurred_at >= interval '30 days' and e.end_at - v.occurred_at < interval '60 days') as the_30_before,
       (select count(*) from v) as all_shown,
       (select count(*) from v where status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved')) as blue_shown
from v cross join e join public.localities l on l.code = v.locality_code
group by l.name order by reports desc limit 6;
