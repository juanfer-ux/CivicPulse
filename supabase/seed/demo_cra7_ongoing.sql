-- DEMO (owner, 2026-11-28): show "Cra 7 #120-18, rampa de acceso" as ongoing instead of Resolved, for the video.
-- Synthetic data only. Run once in the Supabase SQL editor.
-- 'monitoring' matches its history (the last intervention came after the last report). Use 'active' instead if the video needs it red.
begin;
delete from public.problem_events e using public.problems p
 where e.problem_id = p.id and e.kind = 'resolved' and p.dataset = 'problems_v1' and p.location_description = 'Cra 7 #120-18, rampa de acceso';
update public.problems set status = 'monitoring'
 where dataset = 'problems_v1' and location_description = 'Cra 7 #120-18, rampa de acceso';
select reference, status from public.problems where location_description = 'Cra 7 #120-18, rampa de acceso';
commit;

-- To put it back as it was (run on its own):
-- begin;
-- update public.problems set status = 'resolved' where dataset = 'problems_v1' and location_description = 'Cra 7 #120-18, rampa de acceso';
-- insert into public.problem_events (problem_id, kind, payload, actor_type, created_at)
--   select id, 'resolved', jsonb_build_object('reason', 'two cleared interventions and no new occurrence (synthetic operator decision)'), 'operator', now() - interval '40 days'
--   from public.problems where dataset = 'problems_v1' and location_description = 'Cra 7 #120-18, rampa de acceso';
-- commit;
