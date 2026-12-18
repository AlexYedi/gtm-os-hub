-- learning_09_unit_notes — G-06 (GTM-39): cockpit reader for private per-unit notes.
-- ADD-ONLY: one new function. Notes are submissions of kind 'note' (written by uni_submit_artifact),
-- never public (is_public stays false). Service role only, like every uni_* RPC. No public view change.
-- Apply in the Supabase SQL editor, together with the FDE track catalog sync.

create or replace function public.uni_unit_notes(p_unit_ids text[] default null, p_limit int default 200)
returns jsonb language sql security definer set search_path = learning, public stable as $$
  select coalesce(jsonb_agg(to_jsonb(n) order by n.submitted_at desc), '[]'::jsonb)
  from (
    select su.unit_id, s.submission_id, s.title, s.body_md, s.submitted_at
    from learning.submission s
    join learning.submission_unit su on su.submission_id = s.submission_id
    where s.learner_id = public.uni_learner()
      and s.kind = 'note'
      and (p_unit_ids is null or su.unit_id = any(p_unit_ids))
    order by s.submitted_at desc
    limit greatest(p_limit, 1)
  ) n;
$$;

revoke execute on function public.uni_unit_notes(text[], int) from public, anon, authenticated;
grant execute on function public.uni_unit_notes(text[], int) to service_role;
