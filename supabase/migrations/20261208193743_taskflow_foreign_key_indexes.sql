-- Index foreign-key columns used for tenant joins and cleanup.
create index if not exists workspaces_owner_id_idx on public.workspaces(owner_id);
create index if not exists workspace_members_user_id_idx on public.workspace_members(user_id);
create index if not exists projects_created_by_idx on public.projects(created_by);
create index if not exists tasks_project_id_idx on public.tasks(project_id);
create index if not exists tasks_created_by_idx on public.tasks(created_by);
create index if not exists provider_connections_created_by_idx on public.provider_connections(created_by);
create index if not exists communication_channels_created_by_idx on public.communication_channels(created_by);
create index if not exists audit_events_actor_id_idx on public.audit_events(actor_id);
