-- BrightDay private internal order desk.
-- Isolated from public TaskFlow workspaces. Access is granted only through
-- explicit BrightDay team membership. Raw provider events are written by the
-- server-side webhook receiver using the Supabase service role.

create sequence if not exists public.brightday_order_number_seq;

create table if not exists public.brightday_team_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'member' check (role in ('admin','member','viewer')),
  enabled boolean not null default true,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brightday_conversations (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'richautomate',
  provider_conversation_id text,
  customer_phone text not null,
  customer_name text,
  status text not null default 'open' check (status in ('open','waiting','resolved','archived')),
  assigned_to uuid references auth.users(id) on delete set null,
  last_message_at timestamptz,
  last_message_preview text,
  needs_attention boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_conversation_id)
);

create index if not exists brightday_conversations_phone_idx
  on public.brightday_conversations(customer_phone, last_message_at desc);
create index if not exists brightday_conversations_attention_idx
  on public.brightday_conversations(needs_attention, last_message_at desc);

create table if not exists public.brightday_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.brightday_conversations(id) on delete cascade,
  provider_message_id text,
  direction text not null check (direction in ('inbound','outbound')),
  message_type text not null default 'text',
  text_body text,
  media_id text,
  media_url text,
  message_at timestamptz not null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (provider_message_id)
);

create index if not exists brightday_messages_conversation_idx
  on public.brightday_messages(conversation_id, message_at desc);

create table if not exists public.brightday_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'BD-' || lpad(nextval('public.brightday_order_number_seq')::text, 6, '0')
  ),
  conversation_id uuid references public.brightday_conversations(id) on delete set null,
  customer_name text,
  customer_phone text not null,
  status text not null default 'needs_review'
    check (status in ('new','needs_review','awaiting_details','quoted','awaiting_payment','confirmed','preparing','ready_for_delivery','out_for_delivery','delivered','cancelled')),
  occasion text,
  event_date date,
  delivery_date date,
  delivery_time text,
  delivery_address text,
  delivery_instructions text,
  items jsonb not null default '[]'::jsonb,
  customer_budget numeric(12,2) check (customer_budget is null or customer_budget >= 0),
  quoted_amount numeric(12,2) check (quoted_amount is null or quoted_amount >= 0),
  paid_amount numeric(12,2) check (paid_amount is null or paid_amount >= 0),
  currency text not null default 'INR',
  payment_status text not null default 'unverified'
    check (payment_status in ('unverified','pending','partial','paid','refunded','failed')),
  payment_reference text,
  extraction_status text not null default 'needs_review'
    check (extraction_status in ('unprocessed','needs_review','approved','rejected')),
  extraction_confidence numeric(4,3)
    check (extraction_confidence is null or (extraction_confidence >= 0 and extraction_confidence <= 1)),
  extraction_notes text,
  source_provider text not null default 'richautomate',
  source_conversation_id text,
  source_message_ids text[] not null default '{}',
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists brightday_orders_status_idx
  on public.brightday_orders(status, delivery_date, created_at desc);
create index if not exists brightday_orders_phone_idx
  on public.brightday_orders(customer_phone, created_at desc);
create index if not exists brightday_orders_conversation_idx
  on public.brightday_orders(conversation_id);

create table if not exists public.brightday_order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.brightday_orders(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  from_status text,
  to_status text,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists brightday_order_events_order_idx
  on public.brightday_order_events(order_id, created_at desc);

create table if not exists public.brightday_webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'richautomate',
  delivery_id text not null,
  event_name text not null,
  event_payload jsonb not null,
  processing_status text not null default 'awaiting_mapping'
    check (processing_status in ('awaiting_mapping','processed','ignored','failed')),
  processing_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, delivery_id)
);

create index if not exists brightday_webhook_status_idx
  on public.brightday_webhook_deliveries(processing_status, received_at desc);

-- Fixed, zero-argument helpers avoid recursive RLS lookups and cannot be used
-- to probe another user's membership. They return only the caller's access.
create or replace function public.brightday_is_member()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.brightday_team_members m
    where m.user_id = auth.uid()
      and m.enabled = true
  );
$$;

create or replace function public.brightday_can_edit()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.brightday_team_members m
    where m.user_id = auth.uid()
      and m.enabled = true
      and m.role in ('admin','member')
  );
$$;

create or replace function public.brightday_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.brightday_team_members m
    where m.user_id = auth.uid()
      and m.enabled = true
      and m.role = 'admin'
  );
$$;

revoke all on function public.brightday_is_member() from public, anon;
revoke all on function public.brightday_can_edit() from public, anon;
revoke all on function public.brightday_is_admin() from public, anon;
grant execute on function public.brightday_is_member() to authenticated;
grant execute on function public.brightday_can_edit() to authenticated;
grant execute on function public.brightday_is_admin() to authenticated;

create or replace function public.brightday_set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists brightday_team_members_updated_at on public.brightday_team_members;
create trigger brightday_team_members_updated_at
before update on public.brightday_team_members
for each row execute function public.brightday_set_updated_at();

drop trigger if exists brightday_conversations_updated_at on public.brightday_conversations;
create trigger brightday_conversations_updated_at
before update on public.brightday_conversations
for each row execute function public.brightday_set_updated_at();

drop trigger if exists brightday_orders_updated_at on public.brightday_orders;
create trigger brightday_orders_updated_at
before update on public.brightday_orders
for each row execute function public.brightday_set_updated_at();

alter table public.brightday_team_members enable row level security;
alter table public.brightday_conversations enable row level security;
alter table public.brightday_messages enable row level security;
alter table public.brightday_orders enable row level security;
alter table public.brightday_order_events enable row level security;
alter table public.brightday_webhook_deliveries enable row level security;

drop policy if exists brightday_team_members_select on public.brightday_team_members;
create policy brightday_team_members_select on public.brightday_team_members
for select to authenticated
using (user_id = (select auth.uid()) or (select public.brightday_is_admin()));

drop policy if exists brightday_team_members_insert on public.brightday_team_members;
create policy brightday_team_members_insert on public.brightday_team_members
for insert to authenticated
with check ((select public.brightday_is_admin()));

drop policy if exists brightday_team_members_update on public.brightday_team_members;
create policy brightday_team_members_update on public.brightday_team_members
for update to authenticated
using ((select public.brightday_is_admin()))
with check ((select public.brightday_is_admin()));

drop policy if exists brightday_team_members_delete on public.brightday_team_members;
create policy brightday_team_members_delete on public.brightday_team_members
for delete to authenticated
using ((select public.brightday_is_admin()));

drop policy if exists brightday_conversations_select on public.brightday_conversations;
create policy brightday_conversations_select on public.brightday_conversations
for select to authenticated
using ((select public.brightday_is_member()));

drop policy if exists brightday_messages_select on public.brightday_messages;
create policy brightday_messages_select on public.brightday_messages
for select to authenticated
using ((select public.brightday_is_member()));

drop policy if exists brightday_orders_select on public.brightday_orders;
create policy brightday_orders_select on public.brightday_orders
for select to authenticated
using ((select public.brightday_is_member()));

drop policy if exists brightday_orders_insert on public.brightday_orders;
create policy brightday_orders_insert on public.brightday_orders
for insert to authenticated
with check ((select public.brightday_can_edit()) and (created_by is null or created_by = (select auth.uid())));

drop policy if exists brightday_orders_update on public.brightday_orders;
create policy brightday_orders_update on public.brightday_orders
for update to authenticated
using ((select public.brightday_can_edit()))
with check ((select public.brightday_can_edit()));

drop policy if exists brightday_orders_delete on public.brightday_orders;
create policy brightday_orders_delete on public.brightday_orders
for delete to authenticated
using ((select public.brightday_is_admin()));

drop policy if exists brightday_order_events_select on public.brightday_order_events;
create policy brightday_order_events_select on public.brightday_order_events
for select to authenticated
using ((select public.brightday_is_member()));

drop policy if exists brightday_webhook_deliveries_select on public.brightday_webhook_deliveries;
create policy brightday_webhook_deliveries_select on public.brightday_webhook_deliveries
for select to authenticated
using ((select public.brightday_is_admin()));

grant select, insert, update, delete on public.brightday_team_members to authenticated;
grant select on public.brightday_conversations to authenticated;
grant select on public.brightday_messages to authenticated;
grant select, insert, update, delete on public.brightday_orders to authenticated;
grant select on public.brightday_order_events to authenticated;
grant select on public.brightday_webhook_deliveries to authenticated;
grant usage, select on sequence public.brightday_order_number_seq to authenticated;

revoke all on public.brightday_team_members from anon;
revoke all on public.brightday_conversations from anon;
revoke all on public.brightday_messages from anon;
revoke all on public.brightday_orders from anon;
revoke all on public.brightday_order_events from anon;
revoke all on public.brightday_webhook_deliveries from anon;
