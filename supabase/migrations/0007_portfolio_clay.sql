-- learning_07_portfolio_clay — G-04 (GTM-35): the learning plane becomes a GTM Portfolio on Clay University.
-- ADD-ONLY. Nothing is dropped or renamed: the old GTM University rows, progress, time and submissions
-- stay, marked retired. Apply in the Supabase SQL editor (learning is not exposed to the Data API),
-- BEFORE deploying the G-04 code (the public read selects v_public_submissions.unit_ids).
--
-- Pre-flight (run first; must return exactly one row named submission_kind_check):
--   select conname from pg_constraint
--   where conrelid = 'learning.submission'::regclass and contype = 'c' and conname like '%kind%';

begin;

-- ── 1. curriculum_unit: Clay columns + retirement marker ───────────────
alter table learning.curriculum_unit
  add column if not exists unit_type text
    check (unit_type in ('course','lesson','cert_track','cert_step')),  -- null on retired v1 rows
  add column if not exists source_slug text,                            -- Clay's own slug (may change; unit_id never does)
  add column if not exists source_url text
    check (source_url is null or source_url like 'https://%'),
  add column if not exists stated_minutes smallint
    check (stated_minutes is null or stated_minutes >= 0),
  add column if not exists minutes_stated_unit boolean,                 -- false = Clay printed "(n)" with no unit
  add column if not exists verified_on date,
  add column if not exists retired_at timestamptz;

update learning.curriculum_unit
   set retired_at = '2026-12-05'
 where unit_id not like 'clay-%' and retired_at is null;

-- ── 2. submission.kind: widen, never narrow (old values stay valid) ────
alter table learning.submission drop constraint submission_kind_check;
alter table learning.submission add constraint submission_kind_check check (kind in
  ('exercise','project','capstone','note','build','eval','writeup','clay_link'));

-- ── 3. submission_unit: one artifact ↔ many units ──────────────────────
create table if not exists learning.submission_unit (
  submission_id uuid not null references learning.submission(submission_id),
  unit_id       text not null references learning.curriculum_unit(unit_id),
  created_at    timestamptz not null default now(),
  primary key (submission_id, unit_id)
);
create index if not exists idx_submission_unit_unit on learning.submission_unit(unit_id);
alter table learning.submission_unit enable row level security;

drop policy if exists self_submission_unit on learning.submission_unit;
create policy self_submission_unit on learning.submission_unit for all to authenticated
  using (submission_id in (select submission_id from learning.submission
         where learner_id = (select learner_id from learning.learner where auth_user_id = auth.uid())))
  with check (submission_id in (select submission_id from learning.submission
         where learner_id = (select learner_id from learning.learner where auth_user_id = auth.uid())));

-- backfill: every existing submission links to its primary unit
insert into learning.submission_unit (submission_id, unit_id)
  select submission_id, unit_id from learning.submission
  on conflict do nothing;

-- ── 4. public submissions view: APPEND one column (unit_ids) ───────────
-- Same columns, same order, same filter as 0002; Postgres allows appending with CREATE OR REPLACE.
-- Grants to anon carry over. Still no body_md / external_ref / content_hash / learner_id.
create or replace view public.v_public_submissions as
  select s.unit_id, l.handle as learner, s.kind, s.title,
         s.public_summary, s.artifact_url, s.submitted_at::date as submitted_on,
         array(select su.unit_id from learning.submission_unit su
               where su.submission_id = s.submission_id order by su.unit_id) as unit_ids
  from learning.submission s
  join learning.learner l on l.learner_id = s.learner_id
  where s.is_public = true;

-- ── 5. Clay pace (COCKPIT-ONLY; no anon grant, never public — GTM-11 / G-04 D9) ──
-- ratio = actual minutes on done lessons ÷ Clay's stated minutes for those lessons.
-- Estimate is withheld (null) until 4 lessons with stated minutes are done.
create or replace view learning.v_clay_pace as
with lessons as (
  select cu.unit_id, cu.stated_minutes, cu.minutes_stated_unit
  from learning.curriculum_unit cu
  where cu.unit_type = 'lesson' and cu.retired_at is null
),
per as (
  select l.learner_id, le.unit_id, le.stated_minutes, le.minutes_stated_unit,
         coalesce(up.status, 'not_started') = 'done' as is_done,
         coalesce(t.seconds, 0) / 60.0 as actual_min
  from learning.learner l
  cross join lessons le
  left join learning.unit_progress up on up.unit_id = le.unit_id and up.learner_id = l.learner_id
  left join learning.v_unit_time t on t.unit_id = le.unit_id and t.learner_id = l.learner_id
),
agg as (
  select learner_id,
    count(*)                                                        as lessons_total,
    count(*) filter (where is_done)                                 as lessons_done,
    count(*) filter (where is_done and stated_minutes is not null)  as done_with_stated,
    sum(actual_min) filter (where is_done and stated_minutes is not null)     as done_actual_min,
    sum(stated_minutes) filter (where is_done)                      as done_stated_min,
    sum(stated_minutes) filter (where not is_done)                  as remaining_stated_min,
    count(*) filter (where minutes_stated_unit = false)             as unitless_lessons,
    sum(actual_min)                                                 as logged_min
  from per group by learner_id
)
select learner_id, lessons_total, lessons_done,
       round(logged_min::numeric, 0)            as logged_minutes,
       coalesce(done_stated_min, 0)             as done_stated_minutes,
       coalesce(remaining_stated_min, 0)        as remaining_stated_minutes,
       unitless_lessons,
       case when done_with_stated >= 4 and done_stated_min > 0
            then round((done_actual_min / done_stated_min)::numeric, 2) end as pace_ratio,
       case when done_with_stated >= 4 and done_stated_min > 0
            then round(((done_actual_min / done_stated_min) * coalesce(remaining_stated_min, 0))::numeric, 0)
       end as est_remaining_minutes,
       case when done_with_stated >= 8 then 'live'
            when done_with_stated >= 4 then 'warming'
            else 'cold_start' end as confidence_state
from agg;

-- ── 6. Writer: one artifact linked to many units ───────────────────────
create or replace function public.uni_submit_artifact(
  p_unit_ids text[], p_kind text, p_title text, p_body_md text default null,
  p_artifact_url text default null, p_is_public boolean default false, p_public_summary text default null)
returns uuid language plpgsql security definer set search_path = learning, public as $$
declare v_id uuid; v_unit text;
begin
  if p_unit_ids is null or coalesce(array_length(p_unit_ids, 1), 0) = 0 then
    raise exception 'uni_submit_artifact: at least one unit id is required';
  end if;
  -- primary unit = first id; uni_submit_work keeps the existing upsert key
  v_id := public.uni_submit_work(p_unit_ids[1], p_kind, p_title, p_body_md,
                                 p_artifact_url, p_is_public, p_public_summary);
  foreach v_unit in array p_unit_ids loop
    insert into learning.submission_unit (submission_id, unit_id)
      values (v_id, v_unit) on conflict do nothing;
  end loop;
  return v_id;
end $$;

-- ── 7. Cockpit reader: add clay_pace; existing keys unchanged ──────────
create or replace function public.uni_cockpit_state()
returns jsonb language sql security definer set search_path = learning, public stable as $$
  select jsonb_build_object(
    'forecast', (select to_jsonb(f) from learning.v_forecast f where f.learner_id = public.uni_learner() limit 1),
    'clay_pace', (select to_jsonb(p) - 'learner_id' from learning.v_clay_pace p
                  where p.learner_id = public.uni_learner() limit 1),
    'running', (select jsonb_build_object('unit_id', unit_id, 'started_at', started_at)
                from learning.time_entry
                where learner_id = public.uni_learner() and ended_at is null limit 1),
    'time_by_unit', (select coalesce(jsonb_object_agg(unit_id, round(seconds/3600.0,2)),'{}'::jsonb)
                     from learning.v_time_rollup where learner_id = public.uni_learner() and seconds > 0),
    'status_by_unit', (select coalesce(jsonb_object_agg(unit_id,
                         jsonb_build_object('status',status,'level',competency_level)),'{}'::jsonb)
                       from learning.unit_progress where learner_id = public.uni_learner())
  );
$$;

revoke execute on function
  public.uni_submit_artifact(text[], text, text, text, text, boolean, text),
  public.uni_cockpit_state()
  from public, anon, authenticated;
grant execute on function
  public.uni_submit_artifact(text[], text, text, text, text, boolean, text),
  public.uni_cockpit_state()
  to service_role;

commit;
