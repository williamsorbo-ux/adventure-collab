CREATE INDEX IF NOT EXISTS participants_user_id_plan_id_idx ON public.participants (user_id, plan_id);

CREATE OR REPLACE FUNCTION public.user_plan_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT plan_id FROM public.participants WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.user_plan_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_plan_ids() TO authenticated, service_role;

-- plans
DROP POLICY "Anyone can create plans" ON public.plans;
DROP POLICY "Anyone can update plans" ON public.plans;
DROP POLICY "Anyone with the link can read plans" ON public.plans;
CREATE POLICY "Members can read their plans" ON public.plans FOR SELECT TO authenticated
  USING (id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- participants
DROP POLICY "Anyone can read participants" ON public.participants;
DROP POLICY "Anyone can join as participant" ON public.participants;
DROP POLICY "Anyone can update participants" ON public.participants;
DROP POLICY "Anyone can remove participants" ON public.participants;
CREATE POLICY "Members can read participants of their plans" ON public.participants FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR plan_id IN (SELECT public.user_plan_ids()));
CREATE POLICY "Users can update their own participant" ON public.participants FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK ((user_id = (SELECT auth.uid()) OR user_id IS NULL) AND plan_id IN (SELECT public.user_plan_ids()));

-- messages
DROP POLICY "Anyone can read messages" ON public.messages;
DROP POLICY "Anyone can post messages" ON public.messages;
CREATE POLICY "Members can read messages" ON public.messages FOR SELECT TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can post messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- expenses
DROP POLICY "Anyone can read expenses" ON public.expenses;
DROP POLICY "Anyone can add expenses" ON public.expenses;
DROP POLICY "Anyone can update expenses" ON public.expenses;
DROP POLICY "Anyone can delete expenses" ON public.expenses;
CREATE POLICY "Members manage expenses" ON public.expenses FOR ALL TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())))
  WITH CHECK (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- expense_shares
DROP POLICY "Anyone can read expense shares" ON public.expense_shares;
DROP POLICY "Anyone can add expense shares" ON public.expense_shares;
DROP POLICY "Anyone can update expense shares" ON public.expense_shares;
DROP POLICY "Anyone can delete expense shares" ON public.expense_shares;
CREATE POLICY "Members manage expense shares" ON public.expense_shares FOR ALL TO authenticated
  USING (expense_id IN (SELECT e.id FROM public.expenses e WHERE e.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))))
  WITH CHECK (expense_id IN (SELECT e.id FROM public.expenses e WHERE e.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))));

-- settlements
DROP POLICY "Anyone can read settlements" ON public.settlements;
DROP POLICY "Anyone can add settlements" ON public.settlements;
DROP POLICY "Anyone can delete settlements" ON public.settlements;
CREATE POLICY "Members can read settlements" ON public.settlements FOR SELECT TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can add settlements" ON public.settlements FOR INSERT TO authenticated
  WITH CHECK (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can delete settlements" ON public.settlements FOR DELETE TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- memories
DROP POLICY "Anyone can read memories" ON public.memories;
DROP POLICY "Anyone can add memories" ON public.memories;
DROP POLICY "Anyone can delete memories" ON public.memories;
CREATE POLICY "Members can read memories" ON public.memories FOR SELECT TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can add memories" ON public.memories FOR INSERT TO authenticated
  WITH CHECK (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can delete memories" ON public.memories FOR DELETE TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- todos
DROP POLICY "Anyone can read todos" ON public.todos;
DROP POLICY "Anyone can add todos" ON public.todos;
DROP POLICY "Anyone can update todos" ON public.todos;
DROP POLICY "Anyone can delete todos" ON public.todos;
CREATE POLICY "Members manage todos" ON public.todos FOR ALL TO authenticated
  USING (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())))
  WITH CHECK (plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));

-- todo_assignees
DROP POLICY "Anyone can read todo assignees" ON public.todo_assignees;
DROP POLICY "Anyone can add todo assignees" ON public.todo_assignees;
DROP POLICY "Anyone can delete todo assignees" ON public.todo_assignees;
CREATE POLICY "Members can read todo assignees" ON public.todo_assignees FOR SELECT TO authenticated
  USING (todo_id IN (SELECT t.id FROM public.todos t WHERE t.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))));
CREATE POLICY "Members can add todo assignees" ON public.todo_assignees FOR INSERT TO authenticated
  WITH CHECK (todo_id IN (SELECT t.id FROM public.todos t WHERE t.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))));
CREATE POLICY "Members can delete todo assignees" ON public.todo_assignees FOR DELETE TO authenticated
  USING (todo_id IN (SELECT t.id FROM public.todos t WHERE t.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))));

-- profiles: yourself and people you share a plan with
DROP POLICY "Signed-in users can read profiles" ON public.profiles;
CREATE POLICY "Users can read own and plan mates profiles" ON public.profiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR id IN (
      SELECT p2.user_id FROM public.participants p2
      WHERE p2.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))
    )
  );

-- no direct table access without an account
REVOKE ALL ON public.plans, public.participants, public.messages, public.expenses, public.expense_shares,
  public.settlements, public.memories, public.todos, public.todo_assignees FROM anon;

-- storage
DROP POLICY "Anyone can delete memory files" ON storage.objects;
DROP POLICY "Anyone can read memory files" ON storage.objects;
DROP POLICY "Anyone can upload memory files" ON storage.objects;
DROP POLICY "Signed-in users can view avatars" ON storage.objects;
CREATE POLICY "Members can read memory files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'memories' AND (storage.foldername(name))[1] IN (
    SELECT p.plan_id::text FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Members can upload memory files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'memories' AND (storage.foldername(name))[1] IN (
    SELECT p.plan_id::text FROM public.participants p WHERE p.user_id = (SELECT auth.uid())));
CREATE POLICY "Users can view own and plan mates avatars" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR (storage.foldername(name))[1] IN (
      SELECT p2.user_id::text FROM public.participants p2
      WHERE p2.plan_id IN (SELECT p.plan_id FROM public.participants p WHERE p.user_id = (SELECT auth.uid()))
    )
  ));