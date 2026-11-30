-- A parking report type for cars parked along a street too narrow to pass them (owner, 2026-11-29).
-- Run on its own, BEFORE supabase/seed/narrow_street_demo.sql: Postgres cannot use a new enum value in the transaction that adds it.
alter type public.obstruction_subtype add value if not exists 'narrow_street';
