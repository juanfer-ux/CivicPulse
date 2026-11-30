-- Hidden reports (owner, 2026-11-29): a report listed here is not shown to anyone in the app (dashboard, map, counts,
-- agent tools, recurrences), and nothing is deleted. Rows are written only by owner-run SQL; delete a row to show it again.
create table public.hidden_incidents (
  incident_id uuid primary key references public.incidents (id) on delete cascade,
  reason text not null,
  hidden_at timestamptz not null default now()
);
alter table public.hidden_incidents enable row level security; -- no policy: nobody reads or writes it through the API
revoke all on public.hidden_incidents from anon, authenticated;

create function public.is_hidden_incident(p_incident uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.hidden_incidents where incident_id = p_incident)
$$;
revoke execute on function public.is_hidden_incident(uuid) from public, anon;
grant execute on function public.is_hidden_incident(uuid) to authenticated;

-- Restrictive: it narrows what the scope policy already allows. Views and tools run as the caller, so they follow.
create policy "hidden reports are not shown" on public.incidents
  as restrictive for select to authenticated
  using (not public.is_hidden_incident(id));
