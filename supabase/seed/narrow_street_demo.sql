-- Synthetic DEMO recurrence 'narrow_street_v1' (owner, 2026-11-29): cars parked along a narrow one-way street, so other vehicles cannot pass.
-- Every report is made up (is_synthetic = true). The street is real: Calle 12B, La Candelaria (OpenStreetMap: residential, one lane, one way).
-- Run in the Supabase SQL editor AFTER migration 20261129000000_narrow_street_subtype.sql (run that one first, on its own).
-- Adds only its own rows and is re-runnable. One transaction: if the reports do not end in exactly one recurrence, nothing is saved.
-- Re-running recurrence_places.sql removes the places below: run this file again after it.
begin;

delete from public.problems where dataset = 'narrow_street_v1';
delete from public.incidents where evidence_metadata ->> 'dataset' = 'narrow_street_v1';

-- report number, days ago, Bogotá time, vehicle, plate (fictional), platform, metres along the street, what the reporter says
create temp table _r on commit drop as
select gen_random_uuid() as id, t.* from (values
  ( 1, 74, time '12:35', 'car',   'FIC-211', 'salvajes_en_la_via', -6, 'A car is parked along the street and a delivery van cannot get past. Traffic is backing up.'),
  ( 2, 74, time '12:50', 'car',   'FIC-211', 'civic_pulse',        -5, 'The street is too narrow with that car there. Cars are stopped behind us.'),
  ( 3, 74, time '13:20', 'car',   'FIC-212', 'bogota_te_escucha',   9, 'Another vehicle parked on the same block. I did not see a no parking sign.'),
  ( 4, 52, time '19:05', 'car',   'FIC-221', 'simur',               3, 'Parked car narrows the only lane. A taxi had to stop and wait.'),
  ( 5, 52, time '19:30', 'van',   'FIC-222', 'salvajes_en_la_via', 11, 'A van parked behind the first car. Nobody can pass.'),
  ( 6, 52, time '20:10', 'van',   'FIC-222', 'community_channel',  12, 'Queue of cars to the corner. People say there is no sign, so they park here.'),
  ( 7, 31, time '13:05', 'car',   'FIC-231', 'civic_pulse',       -12, 'Car left at the side of the street at lunch time. A truck could not get through.'),
  ( 8, 31, time '13:25', 'car',   'FIC-231', 'salvajes_en_la_via',-11, 'Still parked. Drivers are honking and traffic is stopped.'),
  ( 9, 31, time '14:00', 'car',   'FIC-232', 'simur',               6, 'A second car parked further along, same problem.'),
  (10,  9, time '12:45', 'car',   'FIC-241', 'salvajes_en_la_via', -2, 'Parked on the narrow street again. Vehicles cannot pass.'),
  (11,  9, time '13:10', 'car',   'FIC-241', 'bogota_te_escucha',  -3, 'Traffic jam on the block because of parked cars. There is no sign that forbids it.'),
  (12,  9, time '18:40', 'car',   'FIC-242', 'civic_pulse',         8, 'Evening: another car stopped by the restaurants, the lane is blocked.'),
  (13,  8, time '19:15', 'motorcycle', 'FIC-243', 'community_channel', 14, 'Motorcycle and car parked together, only a motorbike fits through.'),
  (14,  4, time '19:50', 'car',   'FIC-251', 'salvajes_en_la_via',  1, 'Cars parked along the narrow street again at dinner time, by the restaurants. The only lane is blocked and traffic cannot get past.')
) as t(n, days_ago, at_time, vehicle, plate, platform, along_m, said);

insert into public.incidents (id, reference, category, title, description, locality_code, lat, lng, location_description,
  occurred_at, reported_at, vehicle_type, license_plate, obstruction_subtype, evidence_metadata, ai_classification,
  ai_confidence, uncertainty_flags, validation_status, status, is_synthetic)
select r.id, 'PRK-' || lpad((900 + r.n)::text, 4, '0'), 'parking', 'Narrow street blocked by a parked vehicle',
       r.said || ' (Synthetic report.)', 17,
       4.598058 + r.along_m * 0.553 / 111320.0, -74.071378 + r.along_m * -0.833 / (111320.0 * cos(radians(4.598058))),
       'Cl 12B #3-30, calle angosta', o.t, o.t + case r.platform when 'bogota_te_escucha' then interval '27 hours' else interval '10 minutes' end,
       r.vehicle::public.vehicle_type, r.plate, 'narrow_street',
       jsonb_build_object('dataset', 'narrow_street_v1', 'placeholder', true),
       (select name from public.incident_categories where code = 'parking'), 0.70 + (r.n % 25) / 100.0, '{}',
       case when r.n % 5 = 2 then 'human_validated' else 'pending' end,
       (array['received', 'under_review', 'validated'])[1 + r.n % 3]::public.incident_status, true
from _r r cross join lateral (select (((now() at time zone 'America/Bogota')::date - r.days_ago) + r.at_time) at time zone 'America/Bogota' as t) o;

insert into public.incident_sources (incident_id, platform, external_ref, submitted_at, geo_precision, original_category,
                                     original_description, original_status, evidence_refs)
select i.id, r.platform, upper(left(r.platform, 3)) || '-' || i.reference, i.reported_at,
       case when r.platform = 'bogota_te_escucha' then 'address' else 'gps' end, 'Vehículo mal estacionado',
       i.description, 'Recibido', jsonb_build_array(jsonb_build_object('kind', 'photo', 'placeholder', true))
from _r r join public.incidents i on i.id = r.id;
insert into public.incident_source_status (incident_id, source_status, observed_at)
select i.id, 'Recibido', i.reported_at from _r r join public.incidents i on i.id = r.id;
insert into public.incident_media (incident_id, kind, is_placeholder) select r.id, 'photo', true from _r r;

-- Replay in time order: each agency action happens when it would, the rule-based matcher links each report.
do $$
declare r record; v record; pid uuid; iv uuid; done int[] := '{}'; n_problems int; n_linked int;
begin
  for r in select i.id, i.occurred_at from _r t join public.incidents i on i.id = t.id order by i.occurred_at loop
    for v in select * from (values
        (1, 74, time '15:10', 'warning', 'Verbal warning to drivers on the block', 'no_effect'),
        (2, 51, time '08:20', 'fine', 'Fines issued; the cars moved on', 'partial'),
        (3, 31, time '15:45', 'tow', 'Vehicle towed from the street', 'cleared')) as a(k, days_ago, at_time, action_type, descr, outcome)
      -- the action is on the SAME DAY as the last report of the occurrence it follows (owner, 2026-12-02), some hours later and in daylight (to 20:00); the 52-days-ago report ends at 20:10, so its fine is the next morning
      where not (a.k = any(done)) and (((now() at time zone 'America/Bogota')::date - a.days_ago) + a.at_time) at time zone 'America/Bogota' <= r.occurred_at order by a.days_ago desc
    loop
      select l.problem_id into pid from public.incident_current_link l join _r t on t.id = l.incident_id where l.problem_id is not null limit 1;
      if pid is not null then
        insert into public.interventions (problem_id, action_type, agency, performed_at, description, dataset)
          values (pid, v.action_type, 'Secretaría Distrital de Movilidad', (((now() at time zone 'America/Bogota')::date - v.days_ago) + v.at_time) at time zone 'America/Bogota', v.descr, 'narrow_street_v1')
          returning id into iv;
        insert into public.intervention_results (intervention_id, outcome, note, recorded_at)
          values (iv, v.outcome, 'Outcome reported by the agency (synthetic)', (((now() at time zone 'America/Bogota')::date - v.days_ago + 1) + v.at_time) at time zone 'America/Bogota');
        done := done || v.k;
        perform public.refresh_problem_status(pid);
      end if;
    end loop;
    perform public.propose_links(r.id);
  end loop;

  select count(distinct l.problem_id), count(*) into n_problems, n_linked
    from public.incident_current_link l join _r t on t.id = l.incident_id where l.problem_id is not null;
  if n_problems <> 1 or n_linked < 12 or cardinality(done) <> 3 then
    raise exception 'narrow_street_v1 not saved: % recurrence(s), % reports linked, % actions', n_problems, n_linked, cardinality(done);
  end if;
  select l.problem_id into pid from public.incident_current_link l join _r t on t.id = l.incident_id where l.problem_id is not null limit 1;
  -- never take over a recurrence that already existed
  if exists (select 1 from public.incident_current_link l where l.problem_id = pid and l.incident_id not in (select id from _r)) then
    raise exception 'narrow_street_v1 not saved: the reports joined older ones';
  end if;
  update public.problems p set dataset = 'narrow_street_v1', location_description = 'Cl 12B #3-30, calle angosta',
         lat = s.lat, lng = s.lng
    from (select avg(m.lat) as lat, avg(m.lng) as lng from public.incident_current_link l join public.incidents m on m.id = l.incident_id
          where l.problem_id = pid and l.state = 'confirmed') s
    where p.id = pid;
  perform public.refresh_problem_status(pid);
end $$;

-- Places within 100 m, from OpenStreetMap (Overpass), snapshot 2026-11-29. © OpenStreetMap contributors (ODbL).
insert into public.recurrence_places (problem_id, source, source_ref, kind, name, label, lat, lng, dist_m, snapshot_at)
select p.id, 'osm', v.ref, v.kind, v.name, v.label, v.lat, v.lng, round(public.geo_m(p.lat, p.lng, v.lat, v.lng))::int, date '2026-11-29'
from public.problems p
cross join (values
('node634717062', 'other', 'Teatro Gabriel García Márquez', 'theatre', 4.5977071, -74.0710633),
('node1459468400', 'food', 'Centro Plaza', 'restaurant', 4.5983774, -74.0715269),
('node1459468401', 'other', 'Chocolate Hostel', 'hostel', 4.5984524, -74.071481),
('node1459468404', 'education', 'Escuela Taller de Bogotá', 'school', 4.5974345, -74.0705873),
('node1459468409', 'food', 'La Santa', 'restaurant', 4.5978246, -74.070844),
('node1460558019', 'other', 'La Vieja Suiza', 'hotel', 4.5985367, -74.0703363),
('node1460558153', 'food', 'Restaurant-cafe', 'restaurant', 4.598211, -74.070528),
('node1460559677', 'food', 'Osteria italiana', 'restaurant', 4.5983201, -74.0702984),
('node2041139826', 'food', 'La bruja', 'restaurant', 4.5969956, -74.0715945),
('node2078082049', 'food', 'Explora Hostel', 'cafe', 4.5986425, -74.0703923),
('node3114855575', 'other', 'Casa de Postgrados Universidad Autónoma de Colombia', 'educational institution', 4.5984186, -74.0718209),
('node3114860353', 'other', 'Universidad Autónoma de Colombia', 'educational institution', 4.5980557, -74.0723144),
('node3125041925', 'other', 'Swiss Hostal Martinik', 'hostel', 4.5972536, -74.0722186),
('node3687504076', 'other', 'Bogota Bike Tours', 'bicycle rental', 4.5972404, -74.070989),
('node4687641297', 'other', 'Casa De La Vega', 'hotel', 4.5986856, -74.0714961),
('node4782129022', 'food', 'The Corner', 'cafe', 4.5976135, -74.0721845),
('node4784830321', 'shop', 'El Rincón Frances', 'bakery', 4.5989961, -74.0707158),
('node5015573923', 'shop', 'Lavandería the Big Bang', 'laundry', 4.5982117, -74.0703499),
('node5015573924', 'food', 'Espinal la tía', 'cafe', 4.5980044, -74.0714327),
('node5015573925', 'food', 'Mega burguer', 'fast food', 4.5981138, -74.0713457),
('node5015574022', 'food', 'Paco''s', 'fast food', 4.5983761, -74.071674),
('node5015574035', 'other', '', 'ice cream', 4.5987287, -74.0714579),
('node5015574123', 'shop', 'La casa de las muñecas', 'clothes', 4.597997, -74.0706548),
('node5015574125', 'food', 'An Taño', 'cafe', 4.5983301, -74.0715579),
('node5061070621', 'education', 'Fundación Universidad Autónoma de Colombia', 'university', 4.5985279, -74.0719257),
('node5203081704', 'food', 'Duocafé', 'cafe', 4.5989279, -74.0706077),
('node5207321022', 'other', 'La Casa Amarilla', 'hostel', 4.5984915, -74.0703547),
('node5230908521', 'food', 'Café de la Reserva', 'cafe', 4.5973119, -74.0709385),
('node5326189228', 'food', 'Mi Rincón Francés', 'cafe', 4.5989602, -74.0706548),
('node5594887421', 'shop', 'Cerros Bike Tours', 'travel agency', 4.5981525, -74.0716838),
('node5663230521', 'food', 'The Sandwich Boutique', 'cafe', 4.5986784, -74.0704515),
('node5706091421', 'food', 'La Monapizza', 'restaurant', 4.5977142, -74.0720877),
('node5817049955', 'other', 'Orange Experience Guest House', 'hotel', 4.597876, -74.071263),
('node5852133885', 'food', 'Empanadas auténticas', 'restaurant', 4.5973325, -74.0720185),
('node6110169788', 'food', 'La Tarteria', 'cafe', 4.5977875, -74.0719103),
('node6283212089', 'food', 'SPQR', 'restaurant', 4.5975902, -74.0707717),
('node6673438386', 'food', 'Azahar Café', 'cafe', 4.5980556, -74.0704736),
('node6695948185', 'food', 'Ambroccia gourmet 7', 'restaurant', 4.5984574, -74.0716198),
('node9364002739', 'shop', 'Jaguar Tours and Agency', 'travel agency', 4.5980979, -74.0716941),
('node9364002740', 'food', 'Jaguar Coffer House', 'cafe', 4.5981113, -74.0717155),
('node9364011696', 'shop', '', 'copyshop', 4.5979673, -74.0718027),
('node9364041980', 'food', 'Restaurante Secretos del Mar', 'restaurant', 4.5979335, -74.0718248),
('node9364054354', 'food', 'Gracia - Coffee & Brunch', 'restaurant', 4.5980709, -74.071742),
('node9735513646', 'education', 'Universidad CUN', 'university', 4.5984694, -74.0724129),
('node10734218908', 'food', 'Cacaote', 'cafe', 4.5985181, -74.0715748),
('node10778918105', 'food', 'María Candela', 'restaurant', 4.5973693, -74.0719891),
('node12208924302', 'food', 'El Irish', 'pub', 4.5972788, -74.0710944),
('node12470458782', 'shop', 'Florida pan', 'bakery', 4.5973974, -74.0719487),
('node13449883901', 'food', 'Burger Depot', 'restaurant', 4.5976099, -74.0720127),
('node13596885901', 'food', 'Tejo Ancestral', 'bar', 4.5984185, -74.0715115),
('node14085944401', 'food', 'Jaguar Coffee Bogota', 'cafe', 4.5974964, -74.0706913),
('way402971445', 'other', '', 'parking', 4.5976786, -74.0712025),
('way402971446', 'other', '', 'parking', 4.5975445, -74.0717342),
('way755014309', 'other', '', 'parking', 4.5988719, -74.0720841),
('way755014310', 'other', '', 'parking', 4.598839, -74.0719525),
('way755024700', 'other', '', 'parking', 4.5985612, -74.0712319),
('relation10404351', 'education', 'Corporación Unificada Nacional de Educacion Superior - CUN', 'university', 4.5985171, -74.0724312),
('relation10413761', 'other', 'Casa de Poesia Silva', 'museum', 4.5986463, -74.0706364)
) as v(ref, kind, name, label, lat, lng)
where p.dataset = 'narrow_street_v1' and public.geo_m(p.lat, p.lng, v.lat, v.lng) <= 100;

select p.reference, p.location_description, p.status, s.occurrences_n, s.reports_n, s.interventions_n,
       (select count(*) from public.recurrence_places x where x.problem_id = p.id) as places
from public.problems p join public.problem_stats s on s.problem_id = p.id where p.dataset = 'narrow_street_v1';
commit;
