-- Owner-run in the Supabase SQL editor (2026-12-02, "fix the seed"; daylight rule the same day). For a database seeded before this date.
-- An intervention follows ONE occurrence: a vehicle cannot sit in the same place for days, so the action (tow, fine,
-- warning, cleanup) comes the SAME DAY as that occurrence's last report, some hours after it and in DAYLIGHT (06:00 to 20:00
-- Bogotá; after an evening report, the next morning), and its result is recorded
-- the day after, as before. The old seeds placed actions a few days after (84, 66, 36 days ago, whatever the reports did).
-- Only synthetic interventions whose time differs from that rule are moved; the
-- reports, links and statuses are not touched (an action only moves earlier, to just after the same last report, so it
-- still comes before the next occurrence, or a few hours later). Running it twice changes nothing.
begin;

with occ as (
  select occurrence_id, problem_id, last_report_at from public.occurrence_stats where last_report_at is not null
),
target as ( -- the occurrence each intervention follows: the latest one whose last report is before the action
  select v.id, v.performed_at as old_at, o.last_report_at as last_at,
         row_number() over (partition by o.occurrence_id order by v.performed_at, v.id) as k
  from public.interventions v
  join lateral (select * from occ where occ.problem_id = v.problem_id and occ.last_report_at <= v.performed_at
                order by occ.last_report_at desc limit 1) o on true
  where v.is_synthetic
),
new_time as ( -- 40 to 190 minutes after the last report (90 more for each further action of the same occurrence), in daylight: 06:00 to 20:00 Bogotá;
              -- a report that ends too late in the evening gets its action the next morning at 07:00 to 09:00
  select c.*, ((case
           when c.cand < c.day0 + interval '6 hours' then c.day0 + interval '6 hours' + (abs(hashtext(c.id::text || 'm')) % 120) * interval '1 minute' + (c.k - 1) * interval '90 minutes'
           when c.cand > c.day0 + interval '20 hours' then c.day0 + interval '1 day 7 hours' + (abs(hashtext(c.id::text || 'm')) % 120) * interval '1 minute' + (c.k - 1) * interval '90 minutes'
           else c.cand end) at time zone 'America/Bogota') as new_at
  from (select t.*, date_trunc('day', t.last_at at time zone 'America/Bogota') as day0,
               (t.last_at at time zone 'America/Bogota') + interval '40 minutes' + (abs(hashtext(t.id::text)) % 150) * interval '1 minute' + (t.k - 1) * interval '90 minutes' as cand
        from target t) c
),
moved as (
  update public.interventions v set performed_at = n.new_at from new_time n where v.id = n.id and v.performed_at is distinct from n.new_at
  returning v.id, v.performed_at
),
results as (
  update public.intervention_results r set recorded_at = m.performed_at + interval '1 day' from moved m where r.intervention_id = m.id
  returning r.id
)
select (select count(*) from moved) as interventions_moved, (select count(*) from results) as results_moved;

commit;

-- check: every synthetic intervention follows its last report within hours (gap_hours usually 1 to 4; up to about 14 after an evening report)
select count(*) as interventions, max(gap_hours) as widest_gap_hours
from (
  select round((extract(epoch from v.performed_at - o.last_report_at) / 3600)::numeric, 1) as gap_hours
  from public.interventions v
  join lateral (select last_report_at from public.occurrence_stats s where s.problem_id = v.problem_id and s.last_report_at <= v.performed_at
                order by s.last_report_at desc limit 1) o on true
  where v.is_synthetic
) g;
