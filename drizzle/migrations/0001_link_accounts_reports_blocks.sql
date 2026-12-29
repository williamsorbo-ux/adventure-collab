ALTER TABLE public.participants ADD COLUMN user_id uuid;
CREATE INDEX participants_user_id_idx ON public.participants(user_id);

CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('message','memory')),
  content_id uuid NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_reports_plan_id_idx ON public.content_reports(plan_id);
CREATE INDEX content_reports_reporter_id_idx ON public.content_reports(reporter_id);
GRANT SELECT, INSERT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own reports" ON public.content_reports FOR SELECT TO authenticated USING ((select auth.uid()) = reporter_id);
CREATE POLICY "Users can file reports" ON public.content_reports FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = reporter_id);

CREATE TABLE public.user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL DEFAULT auth.uid(),
  blocked_participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (blocker_id, blocked_participant_id)
);
CREATE INDEX user_blocks_blocked_participant_id_idx ON public.user_blocks(blocked_participant_id);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own blocks" ON public.user_blocks FOR SELECT TO authenticated USING ((select auth.uid()) = blocker_id);
CREATE POLICY "Users can block" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = blocker_id);
CREATE POLICY "Users can unblock" ON public.user_blocks FOR DELETE TO authenticated USING ((select auth.uid()) = blocker_id);