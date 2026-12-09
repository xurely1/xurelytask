-- Move BrightDay RLS helpers out of the exposed public API schema.
-- Policies call these private helpers, but PostgREST cannot expose them as RPC endpoints.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.brightday_is_member()
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp as $$
  select exists (select 1 from public.brightday_team_members m
    where m.user_id = auth.uid() and m.enabled = true);
$$;

create or replace function private.brightday_can_edit()
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp as $$
  select exists (select 1 from public.brightday_team_members m
    where m.user_id = auth.uid() and m.enabled = true and m.role in ('admin','member'));
$$;

create or replace function private.brightday_is_admin()
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp as $$
  select exists (select 1 from public.brightday_team_members m
    where m.user_id = auth.uid() and m.enabled = true and m.role = 'admin');
$$;

revoke all on function private.brightday_is_member() from public, anon;
revoke all on function private.brightday_can_edit() from public, anon;
revoke all on function private.brightday_is_admin() from public, anon;
grant execute on function private.brightday_is_member() to authenticated;
grant execute on function private.brightday_can_edit() to authenticated;
grant execute on function private.brightday_is_admin() to authenticated;

-- Remove policies before dropping the old public helpers they reference.
drop policy if exists brightday_team_members_select on public.brightday_team_members;
drop policy if exists brightday_team_members_insert on public.brightday_team_members;
drop policy if exists brightday_team_members_update on public.brightday_team_members;
drop policy if exists brightday_team_members_delete on public.brightday_team_members;
drop policy if exists brightday_conversations_select on public.brightday_conversations;
drop policy if exists brightday_messages_select on public.brightday_messages;
drop policy if exists brightday_orders_select on public.brightday_orders;
drop policy if exists brightday_orders_insert on public.brightday_orders;
drop policy if exists brightday_orders_update on public.brightday_orders;
drop policy if exists brightday_orders_delete on public.brightday_orders;
drop policy if exists brightday_order_events_select on public.brightday_order_events;
drop policy if exists brightday_webhook_deliveries_select on public.brightday_webhook_deliveries;

drop function if exists public.brightday_is_member();
drop function if exists public.brightday_can_edit();
drop function if exists public.brightday_is_admin();

create policy brightday_team_members_select on public.brightday_team_members
for select to authenticated
using (user_id = (select auth.uid()) or (select private.brightday_is_admin()));
create policy brightday_team_members_insert on public.brightday_team_members
for insert to authenticated with check ((select private.brightday_is_admin()));
create policy brightday_team_members_update on public.brightday_team_members
for update to authenticated using ((select private.brightday_is_admin()))
with check ((select private.brightday_is_admin()));
create policy brightday_team_members_delete on public.brightday_team_members
for delete to authenticated using ((select private.brightday_is_admin()));

create policy brightday_conversations_select on public.brightday_conversations
for select to authenticated using ((select private.brightday_is_member()));
create policy brightday_messages_select on public.brightday_messages
for select to authenticated using ((select private.brightday_is_member()));
create policy brightday_orders_select on public.brightday_orders
for select to authenticated using ((select private.brightday_is_member()));
create policy brightday_orders_insert on public.brightday_orders
for insert to authenticated
with check ((select private.brightday_can_edit()) and (created_by is null or created_by = (select auth.uid())));
create policy brightday_orders_update on public.brightday_orders
for update to authenticated using ((select private.brightday_can_edit()))
with check ((select private.brightday_can_edit()));
create policy brightday_orders_delete on public.brightday_orders
for delete to authenticated using ((select private.brightday_is_admin()));
create policy brightday_order_events_select on public.brightday_order_events
for select to authenticated using ((select private.brightday_is_member()));
create policy brightday_webhook_deliveries_select on public.brightday_webhook_deliveries
for select to authenticated using ((select private.brightday_is_admin()));
