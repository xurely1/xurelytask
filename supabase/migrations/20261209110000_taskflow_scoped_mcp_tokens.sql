-- TaskFlow scoped API keys + stateless MCP tools for customer-operated OpenClaw.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.workspace_api_tokens (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null,
  scopes text[] not null default array[
    'brief:read',
    'tasks:read','tasks:write',
    'reminders:read','reminders:write',
    'shopping:read','shopping:write'
  ]::text[],
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint workspace_api_tokens_scopes_check check (
    scopes <@ array[
      'brief:read',
      'tasks:read','tasks:write',
      'reminders:read','reminders:write',
      'shopping:read','shopping:write'
    ]::text[]
  )
);

create index if not exists workspace_api_tokens_workspace_idx
  on public.workspace_api_tokens(workspace_id, created_at desc);
create index if not exists workspace_api_tokens_created_by_idx
  on public.workspace_api_tokens(created_by);

create table if not exists private.workspace_api_token_secrets (
  token_id uuid primary key references public.workspace_api_tokens(id) on delete cascade,
  token_hash text not null unique
);

revoke all on private.workspace_api_token_secrets from public, anon, authenticated;
alter table public.workspace_api_tokens enable row level security;

drop policy if exists workspace_api_tokens_select on public.workspace_api_tokens;
create policy workspace_api_tokens_select on public.workspace_api_tokens
for select to authenticated
using (
  exists (
    select 1 from public.workspaces w
    where w.id=workspace_api_tokens.workspace_id
      and (w.owner_id=(select auth.uid()) or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin')
      ))
  )
);

grant select on public.workspace_api_tokens to authenticated;
revoke insert, update, delete on public.workspace_api_tokens from anon, authenticated;

create or replace function public.create_workspace_api_token(
  p_workspace_id uuid,
  p_name text,
  p_token_hash text,
  p_scopes text[] default array[
    'brief:read',
    'tasks:read','tasks:write',
    'reminders:read','reminders:write',
    'shopping:read','shopping:write'
  ]::text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_name text := left(trim(coalesce(p_name,'')), 80);
  v_allowed text[] := array[
    'brief:read',
    'tasks:read','tasks:write',
    'reminders:read','reminders:write',
    'shopping:read','shopping:write'
  ]::text[];
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode='42501';
  end if;
  if v_name = '' or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}
    raise exception 'invalid_token_request' using errcode='22023';
  end if;
  if p_scopes is null or cardinality(p_scopes)=0 or not (p_scopes <@ v_allowed) then
    raise exception 'invalid_scopes' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.workspaces w
    where w.id=p_workspace_id
      and (w.owner_id=v_uid or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=v_uid and m.role in ('owner','admin')
      ))
  ) then
    raise exception 'workspace_not_accessible' using errcode='42501';
  end if;

  insert into public.workspace_api_tokens(workspace_id,created_by,name,scopes)
  values(p_workspace_id,v_uid,v_name,p_scopes)
  returning id into v_id;

  insert into private.workspace_api_token_secrets(token_id,token_hash)
  values(v_id,p_token_hash);

  return jsonb_build_object('id',v_id,'name',v_name,'scopes',p_scopes,'created_at',now());
end;
$$;

revoke all on function public.create_workspace_api_token(uuid,text,text,text[]) from public;
grant execute on function public.create_workspace_api_token(uuid,text,text,text[]) to authenticated;

create or replace function public.revoke_workspace_api_token(p_token_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_rows bigint := 0;
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode='42501';
  end if;

  update public.workspace_api_tokens t
  set revoked_at=coalesce(t.revoked_at,now())
  where t.id=p_token_id
    and exists (
      select 1 from public.workspaces w
      where w.id=t.workspace_id
        and (w.owner_id=v_uid or exists (
          select 1 from public.workspace_members m
          where m.workspace_id=w.id and m.user_id=v_uid and m.role in ('owner','admin')
        ))
    );
  get diagnostics v_rows = row_count;
  return jsonb_build_object('revoked',v_rows > 0);
end;
$$;

revoke all on function public.revoke_workspace_api_token(uuid) from public;
grant execute on function public.revoke_workspace_api_token(uuid) to authenticated;

create or replace function public.taskflow_mcp_action(
  p_token_hash text,
  p_action text,
  p_args jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_token record;
  v_args jsonb := coalesce(p_args,'{}'::jsonb);
  v_data jsonb;
  v_scope text;
  v_limit integer;
  v_title text;
  v_work_area text;
  v_due timestamptz;
  v_recurrence text;
  v_id uuid;
  v_list_id uuid;
  v_item_id uuid;
  v_reminder public.reminders%rowtype;
  v_next timestamptz;
  v_anchor timestamptz;
  v_month_start timestamptz;
  v_time_of_day interval;
  v_day integer;
  v_last_day integer;
  v_attempts integer := 0;
  v_timezone text := 'Asia/Kolkata';
  v_day_start timestamptz;
  v_day_end timestamptz;
begin
  select t.id,t.workspace_id,t.created_by,t.scopes,t.name
  into v_token
  from private.workspace_api_token_secrets s
  join public.workspace_api_tokens t on t.id=s.token_id
  where s.token_hash=p_token_hash and t.revoked_at is null;

  if not found then
    return jsonb_build_object('error','unauthorized','message','Invalid or revoked TaskFlow API key.');
  end if;

  update public.workspace_api_tokens set last_used_at=now() where id=v_token.id;

  if p_action='auth.check' then
    return jsonb_build_object('ok',true,'workspace_id',v_token.workspace_id,'scopes',v_token.scopes,'key_name',v_token.name);
  end if;

  v_scope := case
    when p_action in ('task_list') then 'tasks:read'
    when p_action in ('task_create','task_complete') then 'tasks:write'
    when p_action in ('reminder_list') then 'reminders:read'
    when p_action in ('reminder_create','reminder_complete') then 'reminders:write'
    when p_action in ('shopping_list_list','shopping_item_list') then 'shopping:read'
    when p_action in ('shopping_list_create','shopping_item_add','shopping_item_check') then 'shopping:write'
    when p_action='daily_brief' then 'brief:read'
    else null
  end;

  if v_scope is null then
    return jsonb_build_object('error','unsupported_action','message','This TaskFlow action is not supported.');
  end if;
  if not (v_token.scopes @> array[v_scope]::text[]) then
    return jsonb_build_object('error','scope_denied','message','This API key does not include the required permission.');
  end if;

  if p_action='daily_brief' then
    select np.timezone into v_timezone
    from public.notification_preferences np
    where np.workspace_id=v_token.workspace_id;
    if v_timezone is null or not exists (
      select 1 from pg_timezone_names where name=v_timezone
    ) then v_timezone := 'Asia/Kolkata'; end if;
    v_day_start := date_trunc('day',now() at time zone v_timezone) at time zone v_timezone;
    v_day_end := v_day_start + interval '1 day';

    return jsonb_build_object(
      'timezone',v_timezone,
      'tasks_due_today',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled') and t.due_at>=v_day_start and t.due_at<v_day_end),
      'overdue_tasks',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled') and t.due_at<v_day_start),
      'completed_today',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.completed_at>=v_day_start and t.completed_at<v_day_end),
      'reminders_due_today',(select count(*) from public.reminders r where r.workspace_id=v_token.workspace_id and r.status='scheduled' and r.due_at>=v_day_start and r.due_at<v_day_end),
      'overdue_reminders',(select count(*) from public.reminders r where r.workspace_id=v_token.workspace_id and r.status='scheduled' and r.due_at<v_day_start),
      'open_tasks',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled')),
      'generated_at',now()
    );
  end if;

  if p_action='task_list' then
    v_limit := greatest(1,least(coalesce((v_args->>'limit')::integer,20),100));
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_data
    from (
      select id,title,status,priority,work_area,due_at,completed_at,created_at
      from public.tasks where workspace_id=v_token.workspace_id
      order by created_at desc limit v_limit
    ) x;
    return v_data;
  elsif p_action='task_create' then
    v_title := left(trim(coalesce(v_args->>'title','')),240);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','title is required.'); end if;
    v_work_area := coalesce(v_args->>'work_area','general');
    if v_work_area not in ('personal','household','product_management','ecommerce','clinic_ops','legal_ops','general') then
      return jsonb_build_object('error','invalid_argument','message','Unsupported work_area.');
    end if;
    v_due := nullif(v_args->>'due_at','')::timestamptz;
    insert into public.tasks(workspace_id,created_by,title,instructions,status,priority,work_area,due_at)
    values(v_token.workspace_id,v_token.created_by,v_title,v_title,'queued',3,v_work_area,v_due)
    returning jsonb_build_object('id',id,'title',title,'status',status,'work_area',work_area,'due_at',due_at,'created_at',created_at)
    into v_data;
    return v_data;
  elsif p_action='task_complete' then
    v_id := (v_args->>'id')::uuid;
    update public.tasks set status='completed',completed_at=now(),updated_at=now()
    where id=v_id and workspace_id=v_token.workspace_id
    returning jsonb_build_object('id',id,'title',title,'status',status,'completed_at',completed_at) into v_data;
    return coalesce(v_data,jsonb_build_object('error','not_found','message','Task not found in this workspace.'));
  elsif p_action='reminder_list' then
    v_limit := greatest(1,least(coalesce((v_args->>'limit')::integer,20),100));
    select coalesce(jsonb_agg(to_jsonb(x) order by x.due_at asc),'[]'::jsonb) into v_data
    from (
      select id,title,description,due_at,recurrence_rule,status,created_at
      from public.reminders where workspace_id=v_token.workspace_id and status<>'dismissed'
      order by due_at asc limit v_limit
    ) x;
    return v_data;
  elsif p_action='reminder_create' then
    v_title := left(trim(coalesce(v_args->>'title','')),240);
    if v_title='' or coalesce(v_args->>'due_at','')='' then
      return jsonb_build_object('error','invalid_argument','message','title and due_at are required.');
    end if;
    v_due := (v_args->>'due_at')::timestamptz;
    v_recurrence := nullif(v_args->>'recurrence_rule','');
    if v_recurrence not in ('daily','weekly','monthly') and v_recurrence is not null then
      return jsonb_build_object('error','invalid_argument','message','recurrence_rule must be daily, weekly or monthly.');
    end if;
    insert into public.reminders(workspace_id,created_by,title,description,due_at,recurrence_rule,status)
    values(v_token.workspace_id,v_token.created_by,v_title,nullif(v_args->>'description',''),v_due,v_recurrence,'scheduled')
    returning jsonb_build_object('id',id,'title',title,'due_at',due_at,'recurrence_rule',recurrence_rule,'status',status)
    into v_data;
    return v_data;
  elsif p_action='reminder_complete' then
    v_id := (v_args->>'id')::uuid;
    select * into v_reminder from public.reminders
    where id=v_id and workspace_id=v_token.workspace_id;
    if not found then return jsonb_build_object('error','not_found','message','Reminder not found in this workspace.'); end if;
    if v_reminder.recurrence_rule is null then
      update public.reminders set status='completed',updated_at=now()
      where id=v_id and workspace_id=v_token.workspace_id;
      return jsonb_build_object('id',v_id,'status','completed');
    end if;
    v_next := v_reminder.due_at;
    v_anchor := greatest(now(),v_next);
    while v_next<=v_anchor and v_attempts<120 loop
      if v_reminder.recurrence_rule='daily' then
        v_next := v_next + interval '1 day';
      elsif v_reminder.recurrence_rule='weekly' then
        v_next := v_next + interval '7 days';
      else
        v_day := extract(day from v_next)::integer;
        v_time_of_day := v_next - date_trunc('day',v_next);
        v_month_start := date_trunc('month',v_next) + interval '1 month';
        v_last_day := extract(day from (v_month_start + interval '1 month - 1 day'))::integer;
        v_next := v_month_start + make_interval(days => least(v_day,v_last_day)-1) + v_time_of_day;
      end if;
      v_attempts := v_attempts + 1;
    end loop;
    update public.reminders set due_at=v_next,status='scheduled',updated_at=now()
    where id=v_id and workspace_id=v_token.workspace_id;
    return jsonb_build_object('id',v_id,'status','scheduled','next_due_at',v_next);
  elsif p_action='shopping_list_list' then
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_data
    from (
      select id,name,notes,created_at from public.shopping_lists
      where workspace_id=v_token.workspace_id and archived_at is null
      order by created_at desc
    ) x;
    return v_data;
  elsif p_action='shopping_list_create' then
    v_title := left(trim(coalesce(v_args->>'name','')),120);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','name is required.'); end if;
    insert into public.shopping_lists(workspace_id,created_by,name)
    values(v_token.workspace_id,v_token.created_by,v_title)
    returning jsonb_build_object('id',id,'name',name,'created_at',created_at) into v_data;
    return v_data;
  elsif p_action='shopping_item_list' then
    v_list_id := (v_args->>'list_id')::uuid;
    if not exists(select 1 from public.shopping_lists l where l.id=v_list_id and l.workspace_id=v_token.workspace_id) then
      return jsonb_build_object('error','not_found','message','Shopping list not found in this workspace.');
    end if;
    select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_order,x.created_at),'[]'::jsonb) into v_data
    from (
      select id,list_id,name,quantity,is_purchased,sort_order,created_at
      from public.shopping_list_items
      where workspace_id=v_token.workspace_id and list_id=v_list_id
      order by sort_order,created_at
    ) x;
    return v_data;
  elsif p_action='shopping_item_add' then
    v_list_id := (v_args->>'list_id')::uuid;
    v_title := left(trim(coalesce(v_args->>'name','')),160);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','name is required.'); end if;
    if not exists(select 1 from public.shopping_lists l where l.id=v_list_id and l.workspace_id=v_token.workspace_id) then
      return jsonb_build_object('error','not_found','message','Shopping list not found in this workspace.');
    end if;
    insert into public.shopping_list_items(workspace_id,list_id,created_by,name,quantity,sort_order)
    values(v_token.workspace_id,v_list_id,v_token.created_by,v_title,nullif(v_args->>'quantity',''),
      (select count(*) from public.shopping_list_items where list_id=v_list_id))
    returning jsonb_build_object('id',id,'list_id',list_id,'name',name,'quantity',quantity,'is_purchased',is_purchased) into v_data;
    return v_data;
  elsif p_action='shopping_item_check' then
    v_item_id := (v_args->>'item_id')::uuid;
    update public.shopping_list_items
    set is_purchased=coalesce((v_args->>'purchased')::boolean,true),
        purchased_at=case when coalesce((v_args->>'purchased')::boolean,true) then now() else null end,
        updated_at=now()
    where id=v_item_id and workspace_id=v_token.workspace_id
    returning jsonb_build_object('id',id,'name',name,'is_purchased',is_purchased,'purchased_at',purchased_at) into v_data;
    return coalesce(v_data,jsonb_build_object('error','not_found','message','Shopping item not found in this workspace.'));
  end if;

  return jsonb_build_object('error','unsupported_action','message','This TaskFlow action is not supported.');
exception
  when invalid_text_representation or datetime_field_overflow or numeric_value_out_of_range then
    return jsonb_build_object('error','invalid_argument','message','One or more supplied values are invalid.');
end;
$$;

revoke all on function public.taskflow_mcp_action(text,text,jsonb) from public;
grant execute on function public.taskflow_mcp_action(text,text,jsonb) to anon, authenticated;
 then
    raise exception 'invalid_token_request' using errcode='22023';
  end if;
  if p_scopes is null or cardinality(p_scopes)=0 or not (p_scopes <@ v_allowed) then
    raise exception 'invalid_scopes' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.workspaces w
    where w.id=p_workspace_id
      and (w.owner_id=v_uid or exists (
        select 1 from public.workspace_members m
        where m.workspace_id=w.id and m.user_id=v_uid and m.role in ('owner','admin')
      ))
  ) then
    raise exception 'workspace_not_accessible' using errcode='42501';
  end if;

  insert into public.workspace_api_tokens(workspace_id,created_by,name,scopes)
  values(p_workspace_id,v_uid,v_name,p_scopes)
  returning id into v_id;

  insert into private.workspace_api_token_secrets(token_id,token_hash)
  values(v_id,p_token_hash);

  return jsonb_build_object('id',v_id,'name',v_name,'scopes',p_scopes,'created_at',now());
end;
$$;

revoke all on function public.create_workspace_api_token(uuid,text,text,text[]) from public;
grant execute on function public.create_workspace_api_token(uuid,text,text,text[]) to authenticated;

create or replace function public.revoke_workspace_api_token(p_token_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_rows bigint := 0;
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode='42501';
  end if;

  update public.workspace_api_tokens t
  set revoked_at=coalesce(t.revoked_at,now())
  where t.id=p_token_id
    and exists (
      select 1 from public.workspaces w
      where w.id=t.workspace_id
        and (w.owner_id=v_uid or exists (
          select 1 from public.workspace_members m
          where m.workspace_id=w.id and m.user_id=v_uid and m.role in ('owner','admin')
        ))
    );
  get diagnostics v_rows = row_count;
  return jsonb_build_object('revoked',v_rows > 0);
end;
$$;

revoke all on function public.revoke_workspace_api_token(uuid) from public;
grant execute on function public.revoke_workspace_api_token(uuid) to authenticated;

create or replace function public.taskflow_mcp_action(
  p_token_hash text,
  p_action text,
  p_args jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_token record;
  v_args jsonb := coalesce(p_args,'{}'::jsonb);
  v_data jsonb;
  v_scope text;
  v_limit integer;
  v_title text;
  v_work_area text;
  v_due timestamptz;
  v_recurrence text;
  v_id uuid;
  v_list_id uuid;
  v_item_id uuid;
  v_reminder public.reminders%rowtype;
  v_next timestamptz;
  v_anchor timestamptz;
  v_month_start timestamptz;
  v_time_of_day interval;
  v_day integer;
  v_last_day integer;
  v_attempts integer := 0;
  v_timezone text := 'Asia/Kolkata';
  v_day_start timestamptz;
  v_day_end timestamptz;
begin
  select t.id,t.workspace_id,t.created_by,t.scopes,t.name
  into v_token
  from private.workspace_api_token_secrets s
  join public.workspace_api_tokens t on t.id=s.token_id
  where s.token_hash=p_token_hash and t.revoked_at is null;

  if not found then
    return jsonb_build_object('error','unauthorized','message','Invalid or revoked TaskFlow API key.');
  end if;

  update public.workspace_api_tokens set last_used_at=now() where id=v_token.id;

  if p_action='auth.check' then
    return jsonb_build_object('ok',true,'workspace_id',v_token.workspace_id,'scopes',v_token.scopes,'key_name',v_token.name);
  end if;

  v_scope := case
    when p_action in ('task_list') then 'tasks:read'
    when p_action in ('task_create','task_complete') then 'tasks:write'
    when p_action in ('reminder_list') then 'reminders:read'
    when p_action in ('reminder_create','reminder_complete') then 'reminders:write'
    when p_action in ('shopping_list_list','shopping_item_list') then 'shopping:read'
    when p_action in ('shopping_list_create','shopping_item_add','shopping_item_check') then 'shopping:write'
    when p_action='daily_brief' then 'brief:read'
    else null
  end;

  if v_scope is null then
    return jsonb_build_object('error','unsupported_action','message','This TaskFlow action is not supported.');
  end if;
  if not (v_token.scopes @> array[v_scope]::text[]) then
    return jsonb_build_object('error','scope_denied','message','This API key does not include the required permission.');
  end if;

  if p_action='daily_brief' then
    select np.timezone into v_timezone
    from public.notification_preferences np
    where np.workspace_id=v_token.workspace_id;
    if v_timezone is null or not exists (
      select 1 from pg_timezone_names where name=v_timezone
    ) then v_timezone := 'Asia/Kolkata'; end if;
    v_day_start := date_trunc('day',now() at time zone v_timezone) at time zone v_timezone;
    v_day_end := v_day_start + interval '1 day';

    return jsonb_build_object(
      'timezone',v_timezone,
      'tasks_due_today',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled') and t.due_at>=v_day_start and t.due_at<v_day_end),
      'overdue_tasks',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled') and t.due_at<v_day_start),
      'completed_today',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.completed_at>=v_day_start and t.completed_at<v_day_end),
      'reminders_due_today',(select count(*) from public.reminders r where r.workspace_id=v_token.workspace_id and r.status='scheduled' and r.due_at>=v_day_start and r.due_at<v_day_end),
      'overdue_reminders',(select count(*) from public.reminders r where r.workspace_id=v_token.workspace_id and r.status='scheduled' and r.due_at<v_day_start),
      'open_tasks',(select count(*) from public.tasks t where t.workspace_id=v_token.workspace_id and t.status not in ('completed','cancelled')),
      'generated_at',now()
    );
  end if;

  if p_action='task_list' then
    v_limit := greatest(1,least(coalesce((v_args->>'limit')::integer,20),100));
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_data
    from (
      select id,title,status,priority,work_area,due_at,completed_at,created_at
      from public.tasks where workspace_id=v_token.workspace_id
      order by created_at desc limit v_limit
    ) x;
    return v_data;
  elsif p_action='task_create' then
    v_title := left(trim(coalesce(v_args->>'title','')),240);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','title is required.'); end if;
    v_work_area := coalesce(v_args->>'work_area','general');
    if v_work_area not in ('personal','household','product_management','ecommerce','clinic_ops','legal_ops','general') then
      return jsonb_build_object('error','invalid_argument','message','Unsupported work_area.');
    end if;
    v_due := nullif(v_args->>'due_at','')::timestamptz;
    insert into public.tasks(workspace_id,created_by,title,instructions,status,priority,work_area,due_at)
    values(v_token.workspace_id,v_token.created_by,v_title,v_title,'queued',3,v_work_area,v_due)
    returning jsonb_build_object('id',id,'title',title,'status',status,'work_area',work_area,'due_at',due_at,'created_at',created_at)
    into v_data;
    return v_data;
  elsif p_action='task_complete' then
    v_id := (v_args->>'id')::uuid;
    update public.tasks set status='completed',completed_at=now(),updated_at=now()
    where id=v_id and workspace_id=v_token.workspace_id
    returning jsonb_build_object('id',id,'title',title,'status',status,'completed_at',completed_at) into v_data;
    return coalesce(v_data,jsonb_build_object('error','not_found','message','Task not found in this workspace.'));
  elsif p_action='reminder_list' then
    v_limit := greatest(1,least(coalesce((v_args->>'limit')::integer,20),100));
    select coalesce(jsonb_agg(to_jsonb(x) order by x.due_at asc),'[]'::jsonb) into v_data
    from (
      select id,title,description,due_at,recurrence_rule,status,created_at
      from public.reminders where workspace_id=v_token.workspace_id and status<>'dismissed'
      order by due_at asc limit v_limit
    ) x;
    return v_data;
  elsif p_action='reminder_create' then
    v_title := left(trim(coalesce(v_args->>'title','')),240);
    if v_title='' or coalesce(v_args->>'due_at','')='' then
      return jsonb_build_object('error','invalid_argument','message','title and due_at are required.');
    end if;
    v_due := (v_args->>'due_at')::timestamptz;
    v_recurrence := nullif(v_args->>'recurrence_rule','');
    if v_recurrence not in ('daily','weekly','monthly') and v_recurrence is not null then
      return jsonb_build_object('error','invalid_argument','message','recurrence_rule must be daily, weekly or monthly.');
    end if;
    insert into public.reminders(workspace_id,created_by,title,description,due_at,recurrence_rule,status)
    values(v_token.workspace_id,v_token.created_by,v_title,nullif(v_args->>'description',''),v_due,v_recurrence,'scheduled')
    returning jsonb_build_object('id',id,'title',title,'due_at',due_at,'recurrence_rule',recurrence_rule,'status',status)
    into v_data;
    return v_data;
  elsif p_action='reminder_complete' then
    v_id := (v_args->>'id')::uuid;
    select * into v_reminder from public.reminders
    where id=v_id and workspace_id=v_token.workspace_id;
    if not found then return jsonb_build_object('error','not_found','message','Reminder not found in this workspace.'); end if;
    if v_reminder.recurrence_rule is null then
      update public.reminders set status='completed',updated_at=now()
      where id=v_id and workspace_id=v_token.workspace_id;
      return jsonb_build_object('id',v_id,'status','completed');
    end if;
    v_next := v_reminder.due_at;
    v_anchor := greatest(now(),v_next);
    while v_next<=v_anchor and v_attempts<120 loop
      if v_reminder.recurrence_rule='daily' then
        v_next := v_next + interval '1 day';
      elsif v_reminder.recurrence_rule='weekly' then
        v_next := v_next + interval '7 days';
      else
        v_day := extract(day from v_next)::integer;
        v_time_of_day := v_next - date_trunc('day',v_next);
        v_month_start := date_trunc('month',v_next) + interval '1 month';
        v_last_day := extract(day from (v_month_start + interval '1 month - 1 day'))::integer;
        v_next := v_month_start + make_interval(days => least(v_day,v_last_day)-1) + v_time_of_day;
      end if;
      v_attempts := v_attempts + 1;
    end loop;
    update public.reminders set due_at=v_next,status='scheduled',updated_at=now()
    where id=v_id and workspace_id=v_token.workspace_id;
    return jsonb_build_object('id',v_id,'status','scheduled','next_due_at',v_next);
  elsif p_action='shopping_list_list' then
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_data
    from (
      select id,name,notes,created_at from public.shopping_lists
      where workspace_id=v_token.workspace_id and archived_at is null
      order by created_at desc
    ) x;
    return v_data;
  elsif p_action='shopping_list_create' then
    v_title := left(trim(coalesce(v_args->>'name','')),120);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','name is required.'); end if;
    insert into public.shopping_lists(workspace_id,created_by,name)
    values(v_token.workspace_id,v_token.created_by,v_title)
    returning jsonb_build_object('id',id,'name',name,'created_at',created_at) into v_data;
    return v_data;
  elsif p_action='shopping_item_list' then
    v_list_id := (v_args->>'list_id')::uuid;
    if not exists(select 1 from public.shopping_lists l where l.id=v_list_id and l.workspace_id=v_token.workspace_id) then
      return jsonb_build_object('error','not_found','message','Shopping list not found in this workspace.');
    end if;
    select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_order,x.created_at),'[]'::jsonb) into v_data
    from (
      select id,list_id,name,quantity,is_purchased,sort_order,created_at
      from public.shopping_list_items
      where workspace_id=v_token.workspace_id and list_id=v_list_id
      order by sort_order,created_at
    ) x;
    return v_data;
  elsif p_action='shopping_item_add' then
    v_list_id := (v_args->>'list_id')::uuid;
    v_title := left(trim(coalesce(v_args->>'name','')),160);
    if v_title='' then return jsonb_build_object('error','invalid_argument','message','name is required.'); end if;
    if not exists(select 1 from public.shopping_lists l where l.id=v_list_id and l.workspace_id=v_token.workspace_id) then
      return jsonb_build_object('error','not_found','message','Shopping list not found in this workspace.');
    end if;
    insert into public.shopping_list_items(workspace_id,list_id,created_by,name,quantity,sort_order)
    values(v_token.workspace_id,v_list_id,v_token.created_by,v_title,nullif(v_args->>'quantity',''),
      (select count(*) from public.shopping_list_items where list_id=v_list_id))
    returning jsonb_build_object('id',id,'list_id',list_id,'name',name,'quantity',quantity,'is_purchased',is_purchased) into v_data;
    return v_data;
  elsif p_action='shopping_item_check' then
    v_item_id := (v_args->>'item_id')::uuid;
    update public.shopping_list_items
    set is_purchased=coalesce((v_args->>'purchased')::boolean,true),
        purchased_at=case when coalesce((v_args->>'purchased')::boolean,true) then now() else null end,
        updated_at=now()
    where id=v_item_id and workspace_id=v_token.workspace_id
    returning jsonb_build_object('id',id,'name',name,'is_purchased',is_purchased,'purchased_at',purchased_at) into v_data;
    return coalesce(v_data,jsonb_build_object('error','not_found','message','Shopping item not found in this workspace.'));
  end if;

  return jsonb_build_object('error','unsupported_action','message','This TaskFlow action is not supported.');
exception
  when invalid_text_representation or datetime_field_overflow or numeric_value_out_of_range then
    return jsonb_build_object('error','invalid_argument','message','One or more supplied values are invalid.');
end;
$$;

revoke all on function public.taskflow_mcp_action(text,text,jsonb) from public;
grant execute on function public.taskflow_mcp_action(text,text,jsonb) to anon, authenticated;
