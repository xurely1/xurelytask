-- Xurely TaskFlow foundation schema.
-- Apply only to a dedicated TaskFlow Supabase project.
-- Every tenant-owned table has RLS enabled. No provider API key is stored in plaintext.

create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  workspace_type text not null default 'personal'
    check (workspace_type in ('personal','professional','organization')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  environment text not null default 'production' check (environment in ('development','staging','production')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, slug)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  created_by uuid not null references auth.users(id),
  title text not null,
  instructions text not null,
  acceptance_criteria text[] not null default '{}',
  priority smallint not null default 3 check (priority between 1 and 5),
  status text not null default 'queued'
    check (status in ('draft','queued','running','waiting_quota','waiting_input','paused','completed','failed','cancelled')),
  provider_strategy jsonb not null default '{}'::jsonb,
  max_attempts integer not null default 8 check (max_attempts between 1 and 100),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.task_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  attempt integer not null,
  provider text,
  model text,
  status text not null default 'queued'
    check (status in ('queued','running','waiting_quota','succeeded','failed','cancelled')),
  checkpoint jsonb not null default '{}'::jsonb,
  output_summary text,
  output_reference text,
  failure_code text,
  failure_detail text,
  quota_reset_at timestamptz,
  next_retry_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  unique (task_id, attempt)
);

create table if not exists public.provider_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null,
  label text not null,
  credential_ciphertext text,
  credential_key_version integer,
  enabled boolean not null default true,
  fallback_order integer not null default 100,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.communication_channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel_type text not null check (channel_type in ('whatsapp','telegram','slack','discord')),
  label text not null,
  connection_ciphertext text,
  enabled boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_preferences (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  daily_digest_enabled boolean not null default true,
  daily_digest_time time not null default '07:00',
  timezone text not null default 'Asia/Kolkata',
  send_task_completion boolean not null default true,
  send_failures boolean not null default true,
  send_quota_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  resource_type text,
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_workspace_idx on public.projects(workspace_id);
create index if not exists tasks_workspace_status_idx on public.tasks(workspace_id,status,priority,created_at);
create index if not exists runs_workspace_status_idx on public.task_runs(workspace_id,status,created_at desc);
create index if not exists runs_retry_idx on public.task_runs(status,next_retry_at) where status='waiting_quota';
create index if not exists providers_workspace_idx on public.provider_connections(workspace_id,enabled,fallback_order);
create index if not exists channels_workspace_idx on public.communication_channels(workspace_id,enabled);
create index if not exists audit_workspace_created_idx on public.audit_events(workspace_id,created_at desc);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.task_runs enable row level security;
alter table public.provider_connections enable row level security;
alter table public.communication_channels enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.audit_events enable row level security;

-- Workspace owner sees/changes their workspace. Members see shared workspace records.
create policy workspace_select on public.workspaces for select to authenticated
using (owner_id=(select auth.uid()) or exists (
  select 1 from public.workspace_members m where m.workspace_id=workspaces.id and m.user_id=(select auth.uid())
));
create policy workspace_insert on public.workspaces for insert to authenticated
with check(owner_id=(select auth.uid()));
create policy workspace_update on public.workspaces for update to authenticated
using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy workspace_delete on public.workspaces for delete to authenticated
using(owner_id=(select auth.uid()));

create policy members_select on public.workspace_members for select to authenticated
using(user_id=(select auth.uid()) or exists (
  select 1 from public.workspaces w where w.id=workspace_members.workspace_id and w.owner_id=(select auth.uid())
));
create policy members_insert on public.workspace_members for insert to authenticated
with check(exists (
  select 1 from public.workspaces w where w.id=workspace_members.workspace_id and w.owner_id=(select auth.uid())
));
create policy members_delete on public.workspace_members for delete to authenticated
using(exists (
  select 1 from public.workspaces w where w.id=workspace_members.workspace_id and w.owner_id=(select auth.uid())
));

-- Tenant data: workspace owner or explicit member.
do $$
declare tab text;
begin
  foreach tab in array array['projects','tasks','task_runs','provider_connections','communication_channels','notification_preferences','audit_events']
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (
        exists (select 1 from public.workspaces w where w.id=%I.workspace_id and
          (w.owner_id=(select auth.uid()) or exists (
            select 1 from public.workspace_members m where m.workspace_id=w.id and m.user_id=(select auth.uid())
          ))
        )
      )', tab || '_select', tab, tab
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (
        exists (select 1 from public.workspaces w where w.id=%I.workspace_id and w.owner_id=(select auth.uid()))
        or exists (select 1 from public.workspace_members m where m.workspace_id=%I.workspace_id and m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'',''member''))
      )', tab || '_insert', tab, tab, tab
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (
        exists (select 1 from public.workspaces w where w.id=%I.workspace_id and
          (w.owner_id=(select auth.uid()) or exists (
            select 1 from public.workspace_members m where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'',''member'')
          ))
        )
      ) with check (
        exists (select 1 from public.workspaces w where w.id=%I.workspace_id and
          (w.owner_id=(select auth.uid()) or exists (
            select 1 from public.workspace_members m where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in (''owner'',''admin'',''member'')
          ))
        )
      )', tab || '_update', tab, tab, tab, tab
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (
        exists (select 1 from public.workspaces w where w.id=%I.workspace_id and w.owner_id=(select auth.uid()))
      )', tab || '_delete_owner', tab, tab
    );
  end loop;
end $$;

-- Keep credentials private: no public SELECT grants beyond authenticated RLS paths.
grant select, insert, update, delete on public.workspaces to authenticated;
grant select, insert, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.task_runs to authenticated;
grant select, insert, update, delete on public.provider_connections to authenticated;
grant select, insert, update, delete on public.communication_channels to authenticated;
grant select, insert, update, delete on public.notification_preferences to authenticated;
grant select, insert, update, delete on public.audit_events to authenticated;

revoke all on public.provider_connections from anon;
revoke all on public.communication_channels from anon;
revoke all on public.task_runs from anon;
revoke all on public.tasks from anon;
revoke all on public.projects from anon;
revoke all on public.workspaces from anon;
revoke all on public.workspace_members from anon;
revoke all on public.notification_preferences from anon;
revoke all on public.audit_events from anon;
