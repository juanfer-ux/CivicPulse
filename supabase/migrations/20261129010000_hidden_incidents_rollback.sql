-- Shows every hidden report again and removes the mechanism.
drop policy "hidden reports are not shown" on public.incidents;
drop function public.is_hidden_incident(uuid);
drop table public.hidden_incidents;
