-- TaskFlow MVP: personal operations, reminders, shopping lists and starter workflow packs.
-- Apply only to the dedicated xurely-taskflow Supabase project.
-- All tenant-owned tables are RLS protected.

alter table public.workspaces
  add column if not exists workflow_pack text not null default 'personal'
  check (workflow_pack in ('personal','product_manager','ecommerce','clinic_ops','legal_ops'));

alter table public.tasks
  add column if not exists work_area text not null default 'personal'
    check (work_area in ('personal','household','product_management','ecommerce','clinic_ops','legal_ops','general')),
  add column if not exists due_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists recurrence_rule text;

create index if not exists tasks_workspace_due_idx
  on public.tasks(workspace_id, due_at)
  where due_at is not null;

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  recurrence_rule text check (recurrence_rule is null or recurrence_rule in ('daily','weekly','monthly')),
  status text not null default 'scheduled'
    check (status in ('scheduled','completed','dismissed')),
  linked_task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reminders_workspace_due_idx
  on public.reminders(workspace_id, due_at, status);

create table if not exists public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shopping_lists_workspace_idx
  on public.shopping_lists(workspace_id, created_at desc);

create table if not exists public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity text,
  is_purchased boolean not null default false,
  sort_order integer not null default 0,
  purchased_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shopping_items_list_idx
  on public.shopping_list_items(list_id, is_purchased, sort_order, created_at);

alter table public.reminders enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;

-- Workspace owner or explicit member can view records. Writes are limited to owners and
-- workspace members with a write role. Existing workspace membership rules are reused.
drop policy if exists reminders_select on public.reminders;
create policy reminders_select on public.reminders for select to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=reminders.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid())
      ))
  )
);

drop policy if exists reminders_insert on public.reminders;
create policy reminders_insert on public.reminders for insert to authenticated
with check (
  created_by=(select auth.uid()) and (
    exists (select 1 from public.workspaces w where w.id=reminders.workspace_id and w.owner_id=(select auth.uid()))
    or exists (select 1 from public.workspace_members m where m.workspace_id=reminders.workspace_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member'))
  )
);

drop policy if exists reminders_update on public.reminders;
create policy reminders_update on public.reminders for update to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=reminders.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
)
with check (
  exists (
    select 1 from public.workspaces w
    where w.id=reminders.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
);

drop policy if exists reminders_delete on public.reminders;
create policy reminders_delete on public.reminders for delete to authenticated
using (exists (
  select 1 from public.workspaces w
  where w.id=reminders.workspace_id and w.owner_id=(select auth.uid())
));

drop policy if exists shopping_lists_select on public.shopping_lists;
create policy shopping_lists_select on public.shopping_lists for select to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=shopping_lists.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid())
      ))
  )
);

drop policy if exists shopping_lists_insert on public.shopping_lists;
create policy shopping_lists_insert on public.shopping_lists for insert to authenticated
with check (
  created_by=(select auth.uid()) and (
    exists (select 1 from public.workspaces w where w.id=shopping_lists.workspace_id and w.owner_id=(select auth.uid()))
    or exists (select 1 from public.workspace_members m where m.workspace_id=shopping_lists.workspace_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member'))
  )
);

drop policy if exists shopping_lists_update on public.shopping_lists;
create policy shopping_lists_update on public.shopping_lists for update to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=shopping_lists.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
)
with check (
  exists (
    select 1 from public.workspaces w
    where w.id=shopping_lists.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
);

drop policy if exists shopping_lists_delete on public.shopping_lists;
create policy shopping_lists_delete on public.shopping_lists for delete to authenticated
using (exists (
  select 1 from public.workspaces w
  where w.id=shopping_lists.workspace_id and w.owner_id=(select auth.uid())
));

drop policy if exists shopping_items_select on public.shopping_list_items;
create policy shopping_items_select on public.shopping_list_items for select to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=shopping_list_items.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid())
      ))
  )
);

drop policy if exists shopping_items_insert on public.shopping_list_items;
create policy shopping_items_insert on public.shopping_list_items for insert to authenticated
with check (
  created_by=(select auth.uid()) and
  exists (
    select 1 from public.shopping_lists l
    join public.workspaces w on w.id=l.workspace_id
    where l.id=shopping_list_items.list_id
      and l.workspace_id=shopping_list_items.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
);

drop policy if exists shopping_items_update on public.shopping_list_items;
create policy shopping_items_update on public.shopping_list_items for update to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=shopping_list_items.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
)
with check (
  exists (
    select 1 from public.shopping_lists l
    join public.workspaces w on w.id=l.workspace_id
    where l.id=shopping_list_items.list_id
      and l.workspace_id=shopping_list_items.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','member')
      ))
  )
);

drop policy if exists shopping_items_delete on public.shopping_list_items;
create policy shopping_items_delete on public.shopping_list_items for delete to authenticated
using (exists (
  select 1 from public.workspaces w
  where w.id=shopping_list_items.workspace_id and w.owner_id=(select auth.uid())
));

grant select, insert, update, delete on public.reminders to authenticated;
grant select, insert, update, delete on public.shopping_lists to authenticated;
grant select, insert, update, delete on public.shopping_list_items to authenticated;

revoke all on public.reminders from anon;
revoke all on public.shopping_lists from anon;
revoke all on public.shopping_list_items from anon;
