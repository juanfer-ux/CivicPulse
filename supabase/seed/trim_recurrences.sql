-- Demo trim (owner, 2026-11-29): leaves 6 active, 3 monitoring and 1 resolved recurrence, and removes 10 % of the
-- resolved reports. Run once in the Supabase SQL editor, after the other seeds.
-- PERMANENT: there is no undo. Re-running the seeds brings the data back; then run this again.
-- All of it or nothing: any unexpected count stops the script and nothing is removed. A second run does nothing.
do $$
declare
  gone constant text[] := array['PR-00083','PR-00084','PR-00088','PR-00090','PR-00094','PR-00095','PR-00096'];
  v_problems uuid[];
  v_reports uuid[];
  v_resolved uuid[];
begin
  select array_agg(id) into v_problems from public.problems where reference = any(gone) and status = 'active' and is_synthetic;
  if v_problems is null then raise notice 'Nothing to remove'; return; end if;
  if cardinality(v_problems) <> 7 then raise exception 'Expected 7 active recurrences, found %', cardinality(v_problems); end if;

  select array_agg(distinct incident_id) into v_reports from public.incident_links where problem_id = any(v_problems);
  if exists (select 1 from public.incident_links where incident_id = any(v_reports) and (problem_id is null or not problem_id = any(v_problems))) then
    raise exception 'A report is also linked elsewhere';
  end if;

  -- 10 % of the resolved reports that belong to no recurrence, spread by a hash of the reference
  select array_agg(id) into v_resolved from (
    select i.id, row_number() over (order by md5(i.reference)) as n, count(*) over () as total
    from public.incidents i
    where i.status = 'resolved' and i.is_synthetic
      and not exists (select 1 from public.incident_links l where l.incident_id = i.id and l.problem_id is not null)
  ) t where n <= round(total * 0.10);

  delete from public.incidents where id = any(v_reports || v_resolved) and is_synthetic; -- with their links, media and sources
  delete from public.problems where id = any(v_problems); -- with their occurrences, interventions, events and places
  raise notice 'Removed 7 recurrences, % of their reports and % resolved reports', cardinality(v_reports), coalesce(cardinality(v_resolved), 0);
end $$;

-- What is left.
select 'recurrence ' || status::text as what, count(*) from public.problems where merged_into is null group by status
union all select 'reports', count(*) from public.incidents
union all select 'resolved reports', count(*) from public.incidents where status = 'resolved'
order by 1;
