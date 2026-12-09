-- Supporting indexes for new personal operations foreign keys.
create index if not exists reminders_created_by_idx
  on public.reminders(created_by);
create index if not exists reminders_linked_task_id_idx
  on public.reminders(linked_task_id) where linked_task_id is not null;
create index if not exists shopping_lists_created_by_idx
  on public.shopping_lists(created_by);
create index if not exists shopping_items_created_by_idx
  on public.shopping_list_items(created_by);
create index if not exists shopping_items_workspace_idx
  on public.shopping_list_items(workspace_id);
