-- Removes only the six demo recurrences of official_spots_demo.sql, with their reports and actions. Run in the Supabase SQL editor.
begin;
delete from public.problems where dataset = 'official_spots_v1';
delete from public.incidents where evidence_metadata ->> 'dataset' = 'official_spots_v1';
commit;
