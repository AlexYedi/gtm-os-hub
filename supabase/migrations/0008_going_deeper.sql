-- learning_08_going_deeper — G-05 (GTM-38): post-Clay modules 4–8 (final structure, Alex 6 Dec 2026).
-- DATA ONLY, add-only, re-runnable. No schema change, no public view change.
-- GTM University was re-scoped when Clay University became the better foundation (CLAUDE.md). Units in the
-- current plan come back under their ORIGINAL ids (only retired_at clears; complexity unchanged). Units outside
-- the plan stay in the database unchanged. Module, order, mode and role tags live in content/deeper/modules.ts
-- (display only — nothing is locked). Apply in the Supabase SQL editor.

begin;

-- 1. 21 original units in the current plan (M4–M7 motion units, the optional win/loss unit, M8 stack depth).
update learning.curriculum_unit set retired_at = null
where unit_id in (
  'd3-sde-explainable',
  'd10-cr-discovery', 'd10-cr-demo', 'd2-am-roi-model', 'd1-deal-memo', 'd10-cr-deal-walkthrough', 'd10-cr-ai-fluency',
  'd7-msp', 'd3-sde-identity',
  'd7-health', 'd10-cr-qbr', 'd10-cr-renewal-save', 'd10-cr-book-review', 'd7-winloss',
  'd9-tc-design-doc', 'd5-eval-harness', 'd5-ov-gates', 'd10-th-signal-precision', 'd4-exp-ab-design',
  'd4-exp-causal', 'd3-sde-closed-won-icp'
);

-- 2. Four new units (no parent: membership is in code). Subtask level so v_progress_rollup counts them.
insert into learning.curriculum_unit
  (unit_id, parent_id, level, domain_id, competency_mode, kind, title, complexity, is_capstone, sort_order)
values
  ('m7-plg-usage-queue',   null, 'subtask', 'deeper', 'leveled', 'project',  'Mixed inbound + usage + open-deal queue', 3, false, 0),
  ('m7-plg-user-to-buyer', null, 'subtask', 'deeper', 'leveled', 'exercise', 'Power user to economic buyer',            2, false, 0),
  ('m5-commercial-close',  null, 'subtask', 'deeper', 'leveled', 'exercise', 'Commercial close',                        3, false, 0),
  ('m5-pipeline-forecast', null, 'subtask', 'deeper', 'leveled', 'exercise', 'Pipeline forecast',                       3, false, 0)
on conflict (unit_id) do update set
  title = excluded.title, kind = excluded.kind, complexity = excluded.complexity,
  domain_id = excluded.domain_id, retired_at = null, synced_at = now();

commit;

-- Verify (expect: 21 | 4)
select
  (select count(*) from learning.curriculum_unit where unit_id like 'd%' and retired_at is null) as promoted,
  (select count(*) from learning.curriculum_unit where unit_id like 'm5-%' or unit_id like 'm7-%') as new_units;
