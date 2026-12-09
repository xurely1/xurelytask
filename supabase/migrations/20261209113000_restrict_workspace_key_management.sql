-- Restrict API key creation and revocation to authenticated workspace owners/admins.
revoke execute on function public.create_workspace_api_token(uuid,text,text,text[]) from public, anon;
grant execute on function public.create_workspace_api_token(uuid,text,text,text[]) to authenticated;

revoke execute on function public.revoke_workspace_api_token(uuid) from public, anon;
grant execute on function public.revoke_workspace_api_token(uuid) to authenticated;
