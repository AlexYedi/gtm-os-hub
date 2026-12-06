-- learning_08_going_deeper — G-05 (GTM-38): Going Deeper modules 4–7.
-- DATA ONLY, add-only, re-runnable. No schema change, no public view change.
-- CLAUDE.md exception (GTM-38): units promoted into Going Deeper are un-retired under their original ids;
-- the new m7- units are Alex's own build briefs. Module membership and order live in content/deeper/modules.ts
-- (display only — nothing is locked). Apply in the Supabase SQL editor.

begin;

-- 1. Promote 18 retired v1 units back (rows, ids, progress and time untouched; only retired_at clears).
update learning.curriculum_unit set retired_at = null
where unit_id in (
  'd3-sde-explainable', 'd10-th-signal-precision', 'd3-act-warm-crm', 'd3-sde-closed-won-icp',
  'd2-am-roi-model', 'd4-exp-ab-design', 'd10-th-inbound-funnel', 'd4-exp-causal',
  'd5-eval-harness', 'd5-ov-gates', 'd9-tc-design-doc',
  'd7-health', 'd7-msp', 'd10-cr-qbr',
  'd3-act-pipeline-agent', 'd10-cr-renewal-save', 'd1-deal-memo', 'd10-cr-book-review'
);

-- 2. Two new units (no parent: membership is in code). Subtask level so v_progress_rollup counts them.
insert into learning.curriculum_unit
  (unit_id, parent_id, level, domain_id, competency_mode, kind, title, complexity, is_capstone, sort_order)
values
  ('m7-plg-usage-queue',   null, 'subtask', 'deeper', 'leveled', 'project',  'Product-signal queue',          3, false, 1),
  ('m7-plg-user-to-buyer', null, 'subtask', 'deeper', 'leveled', 'exercise', 'Power user to economic buyer',  2, false, 2)
on conflict (unit_id) do update set
  title = excluded.title, kind = excluded.kind, complexity = excluded.complexity,
  domain_id = excluded.domain_id, retired_at = null, synced_at = now();

commit;

-- Verify (expect: 18 promoted | 2 new)
select
  (select count(*) from learning.curriculum_unit where unit_id like 'd%' and retired_at is null) as promoted,
  (select count(*) from learning.curriculum_unit where unit_id like 'm7-%') as new_units;
