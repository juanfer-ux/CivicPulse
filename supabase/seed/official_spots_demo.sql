-- Synthetic DEMO recurrences 'official_spots_v1' (owner, 2026-12-08): six recurrences placed where Bogotá's official open data
-- has something to say: three on listed illegal-dumping hotspots, three at the end of an operating paid parking stretch.
-- Every report and action is made up (is_synthetic = true). Only the places are real.
-- Sources (datosabiertos.bogota.gov.co, read 2026-12-08):
--   Puntos Críticos Arrojo Clandestino Residuos, UAESP, CC BY-SA 4.0 (positions and addresses of spots 1-3)
--   Zona de Parqueo Pago, Terminal de Transporte, CC BY 4.0 (positions and street names of spots 4-6)
-- Adds only its own rows and is re-runnable. One transaction: if a spot does not end in exactly one recurrence of its own,
-- nothing is saved. Remove with official_spots_remove.sql. No OpenStreetMap places are loaded for these yet.
begin;

delete from public.problems where dataset = 'official_spots_v1';
delete from public.incidents where evidence_metadata ->> 'dataset' = 'official_spots_v1';

-- spot, category, locality, lat, lng, street direction (east, north), address, subtype
create temp table _s on commit drop as select * from (values
  (1, 'illegal_dumping', 8, 4.625343, -74.162590, 0.0, 1.0, 'Cra 80F con Cl 41F', 'household_waste'),  -- hotspot 264, Kennedy
  (2, 'illegal_dumping', 14, 4.612176, -74.080755, 0.0, 1.0, 'Dg 19A #19', 'construction_debris'),  -- hotspot 230, Los Mártires
  (3, 'illegal_dumping', 3, 4.595364, -74.081053, 0.0, 1.0, 'Cl 6 con Cra 9', 'bulky_items'),  -- hotspot 4, Santa Fe
  (4, 'parking', 2, 4.665287, -74.055284, -0.806, 0.591, 'Cl 80 entre Cra 12 y Cra 12A', 'intersection'),  -- paid zone 811, Chapinero
  (5, 'parking', 13, 4.635118, -74.079195, -0.983, 0.185, 'Cl 45A entre Cra 28 y Av. Cra 30', 'intersection'),  -- paid zone 443, Teusaquillo
  (6, 'parking', 1, 4.709476, -74.049814, -0.979, 0.205, 'Cl 127B bis entre Av. Cra 19 y Cra 20', 'intersection') -- paid zone 656, Usaquén
) as t(spot, category, locality, lat, lng, ux, uy, address, subtype);

-- report, days ago, Bogotá time, which visit (1 to 3), metres along the street
create temp table _r on commit drop as
select gen_random_uuid() as id, s.*, v.*
from _s s cross join (values
  (1, 58, time '08:10', 1, -3), (2, 58, time '08:40', 1, 0), (3, 58, time '09:30', 1, 2),
  (4, 33, time '12:20', 2, 4),  (5, 33, time '12:45', 2, 3), (6, 33, time '13:30', 2, -2),
  (7,  6, time '17:50', 3, 1),  (8,  6, time '18:15', 3, -1), (9,  6, time '18:55', 3, 0)
) as v(n, days_ago, at_time, visit, along_m);

insert into public.incidents (id, reference, category, title, description, locality_code, lat, lng, location_description,
  occurred_at, reported_at, vehicle_type, license_plate, obstruction_subtype, subtype, evidence_metadata, ai_classification,
  ai_confidence, uncertainty_flags, validation_status, status, is_synthetic)
select r.id,
       case when r.category = 'parking' then 'PRK-' else 'DMP-' end || lpad((920 + (r.spot - 1) * 10 + r.n)::text, 4, '0'),
       r.category,
       case when r.category = 'parking' then 'Corner blocked by a parked vehicle'
            else initcap(replace(r.subtype, '_', ' ')) || ' left in public space' end,
       case when r.category = 'parking' then 'A car is parked on the corner, past the marked bays, and others cannot turn.'
            else 'Waste has been left on the street at this spot and it is blocking part of the way.' end || ' (Synthetic report.)',
       r.locality,
       r.lat + r.along_m * r.uy / 111320.0, r.lng + r.along_m * r.ux / (111320.0 * cos(radians(r.lat))),
       r.address, o.t, o.t + interval '10 minutes',
       (case when r.category = 'parking' then 'car' else 'other' end)::public.vehicle_type,
       case when r.category = 'parking' then 'FIC-' || (600 + r.spot * 10 + r.visit) end,
       case when r.category = 'parking' then r.subtype::public.obstruction_subtype end,
       case when r.category <> 'parking' then r.subtype end,
       jsonb_build_object('dataset', 'official_spots_v1', 'placeholder', true),
       (select name from public.incident_categories where code = r.category),
       0.70 + ((r.spot * 3 + r.n) % 25) / 100.0, '{}',
       case when r.n % 5 = 2 then 'human_validated' else 'pending' end,
       (array['received', 'under_review', 'validated'])[1 + r.n % 3]::public.incident_status, true
from _r r cross join lateral (select (((now() at time zone 'America/Bogota')::date - r.days_ago) + r.at_time) at time zone 'America/Bogota' as t) o;

insert into public.incident_sources (incident_id, platform, external_ref, submitted_at, geo_precision, original_category,
                                     original_description, original_status, evidence_refs)
select i.id, p.platform, upper(left(p.platform, 3)) || '-' || i.reference, i.reported_at, 'gps',
       case when r.category = 'parking' then 'Vehículo mal estacionado' else 'Disposición ilegal de residuos' end,
       i.description, 'Recibido', jsonb_build_array(jsonb_build_object('kind', 'photo', 'placeholder', true))
from _r r join public.incidents i on i.id = r.id
cross join lateral (select case when r.category = 'parking'
    then (array['salvajes_en_la_via', 'simur', 'civic_pulse'])[1 + r.n % 3]
    else (array['community_channel', 'uaesp', 'civic_pulse'])[1 + r.n % 3] end as platform) p;
insert into public.incident_source_status (incident_id, source_status, observed_at)
select i.id, 'Recibido', i.reported_at from _r r join public.incidents i on i.id = r.id;
insert into public.incident_media (incident_id, kind, is_placeholder) select r.id, 'photo', true from _r r;

-- Replay in time order, spot by spot: an agency action follows each of the first two visits; the rule-based matcher links each report.
do $$
declare s record; r record; pid uuid; iv uuid; done int; n_problems int; n_linked int;
begin
  for s in select * from _s order by spot loop
    done := 0;
    for r in select i.id, i.occurred_at, t.visit from _r t join public.incidents i on i.id = t.id where t.spot = s.spot order by i.occurred_at loop
      if r.visit > done + 1 then
        select l.problem_id into pid from public.incident_current_link l join _r t on t.id = l.incident_id
          where t.spot = s.spot and l.problem_id is not null limit 1;
        if pid is not null then
          done := done + 1;
          insert into public.interventions (problem_id, action_type, agency, performed_at, description, dataset)
            values (pid, case when s.category = 'parking' then 'fine' else 'cleanup' end,
                    case when s.category = 'parking' then 'Secretaría Distrital de Movilidad' else 'UAESP' end,
                    r.occurred_at - interval '20 days',
                    case when s.category = 'parking' then 'Fine issued; the car moved on' else 'Waste collected from the spot' end,
                    'official_spots_v1')
            returning id into iv;
          insert into public.intervention_results (intervention_id, outcome, note, recorded_at)
            values (iv, 'cleared', 'Outcome reported by the agency (synthetic)', r.occurred_at - interval '19 days');
          perform public.refresh_problem_status(pid);
        end if;
      end if;
      perform public.propose_links(r.id);
    end loop;

    select count(distinct l.problem_id), count(*) into n_problems, n_linked
      from public.incident_current_link l join _r t on t.id = l.incident_id where t.spot = s.spot and l.problem_id is not null;
    if n_problems <> 1 or n_linked < 7 or done <> 2 then
      raise exception 'official_spots_v1 not saved: spot %, % recurrence(s), % reports linked, % actions', s.spot, n_problems, n_linked, done;
    end if;
    select l.problem_id into pid from public.incident_current_link l join _r t on t.id = l.incident_id where t.spot = s.spot and l.problem_id is not null limit 1;
    if exists (select 1 from public.incident_current_link l where l.problem_id = pid and l.incident_id not in (select id from _r where spot = s.spot)) then
      raise exception 'official_spots_v1 not saved: spot % joined older reports', s.spot;
    end if;
    update public.problems p set dataset = 'official_spots_v1', location_description = s.address, lat = s.lat, lng = s.lng where p.id = pid;
    perform public.refresh_problem_status(pid);
  end loop;
end $$;

select p.reference, p.category, p.location_description, p.status, s.occurrences_n, s.reports_n, s.interventions_n
from public.problems p join public.problem_stats s on s.problem_id = p.id where p.dataset = 'official_spots_v1' order by p.category, p.reference;
commit;
