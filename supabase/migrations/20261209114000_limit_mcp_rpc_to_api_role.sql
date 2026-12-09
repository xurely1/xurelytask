-- The remote MCP endpoint authenticates with a TaskFlow bearer key, not a Supabase user session.
revoke execute on function public.taskflow_mcp_action(text,text,jsonb) from authenticated;
grant execute on function public.taskflow_mcp_action(text,text,jsonb) to anon;
