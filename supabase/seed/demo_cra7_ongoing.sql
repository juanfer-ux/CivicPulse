-- DEMO (owner, 2026-11-28): show "Cra 7 #120-18, rampa de acceso" as Monitoring instead of Resolved, for the video.
-- Synthetic data only. Run in the Supabase SQL editor (already run on 2026-11-28). Nothing is deleted: the planted
-- "resolved" entry is relabelled "note", which the app does not show.
-- 'monitoring' matches its history (the last intervention came after the last report). Use 'active' if the video needs it red.
begin;
update public.problem_events e set kind = 'note' from public.problems p
 where e.problem_id = p.id and e.kind = 'resolved' and p.dataset = 'problems_v1' and p.location_description = 'Cra 7 #120-18, rampa de acceso';
update public.problems set status = 'monitoring'
 where dataset = 'problems_v1' and status = 'resolved' and location_description = 'Cra 7 #120-18, rampa de acceso';
commit;
select reference, status from public.problems where location_description = 'Cra 7 #120-18, rampa de acceso';

-- To put it back as it was (run on its own):
-- begin;
-- update public.problem_events e set kind = 'resolved' from public.problems p
--  where e.problem_id = p.id and e.kind = 'note' and e.payload ->> 'reason' like 'two cleared interventions%'
--    and p.dataset = 'problems_v1' and p.location_description = 'Cra 7 #120-18, rampa de acceso';
-- update public.problems set status = 'resolved' where dataset = 'problems_v1' and location_description = 'Cra 7 #120-18, rampa de acceso';
-- commit;
