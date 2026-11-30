-- Removes the cases made on the demo recurrence 'narrow_street_v1', so the "approve and send" steps can be shown again.
-- Run in the Supabase SQL editor. Only rows whose evidence points at that recurrence are deleted; the audit trail stays (it is a log).
begin;

delete from public.decisions d using public.recommendations r, public.problems p
where d.recommendation_id = r.id and r.evidence ->> 'problem_id' = p.id::text and p.dataset = 'narrow_street_v1';

delete from public.recommendations r using public.problems p
where r.evidence ->> 'problem_id' = p.id::text and p.dataset = 'narrow_street_v1';

select count(*) as cases_left from public.recommendations r join public.problems p on r.evidence ->> 'problem_id' = p.id::text where p.dataset = 'narrow_street_v1';
commit;
