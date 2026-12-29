<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Mobile app
- The phone app lives in `expo/` and mirrors the web app's screens, palette and fonts; change a shared look in both `src/styles.css` and `expo/global.css` + `expo/lib/theme.ts`. Why: the owner wants one interface on web and phone.
- The phone reads and writes data only through operations in `src/routes/api/public/` (generated client `expo/lib/api.gen.ts`); its Supabase client is for sign-in only. Why: installed builds depend on that contract.
- The phone app requires an account; the web app keeps guest join by name. A signed-in person is linked to a plan through `participants.user_id`.

## Data access
- Plan tables are closed to callers without an account; RLS lets signed-in users reach only plans they are a participant of. Web guests read and write through the server functions in `src/lib/guest.functions.ts`, which resolve the plan from its share code and use the privileged client scoped to that plan. Never add an open (`true`) policy or a browser `supabase.from()` call for plan data. Why: the share link is the only thing that lets a guest in.
