-- Demo trim (owner, 2026-11-29): hides 15 % of the approved reports (validated, intervention proposed or approved,
-- resolved): 57 of 379, all taken from reports that belong to no recurrence, so no recurrence changes.
-- Run once in the Supabase SQL editor, after migration 20261129010000_hidden_incidents.sql. Nothing is deleted.
-- Show them again:  delete from public.hidden_incidents where reason = 'demo: 15 % of approved';
do $$
declare
  v_reason constant text := 'demo: 15 % of approved';
  v_all int;
  v_n int;
begin
  if exists (select 1 from public.hidden_incidents where reason = v_reason) then raise notice 'Already hidden'; return; end if;
  select count(*) into v_all from public.incidents
  where status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved') and is_synthetic;
  if v_all <> 379 then raise exception 'Expected 379 approved reports, found %: nothing hidden', v_all; end if;

  insert into public.hidden_incidents (incident_id, reason)
  select i.id, v_reason from public.incidents i
  where i.status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved') and i.is_synthetic
    and not exists (select 1 from public.incident_links l where l.incident_id = i.id and l.problem_id is not null)
  order by md5(i.reference) -- spread by a hash of the reference
  limit round(v_all * 0.15);
  get diagnostics v_n = row_count;
  if v_n <> 57 then raise exception 'Expected 57 reports to hide, found %: nothing hidden', v_n; end if;
end $$;

select 'approved reports shown' as what, count(*) from public.incidents i
where status in ('validated', 'intervention_proposed', 'intervention_approved', 'resolved') and not public.is_hidden_incident(i.id)
union all select 'reports shown', count(*) from public.incidents i where not public.is_hidden_incident(i.id)
union all select 'hidden reports', count(*) from public.hidden_incidents
order by 1;
