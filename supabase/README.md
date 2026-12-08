# Supabase setup

Use a dedicated Supabase project named `xurely-taskflow` in a Xurely-owned organization.

Apply migrations in order. Never apply TaskFlow migrations to SutoHealth.

The SQL enables RLS for all public tables. Before inviting additional workspace members, review and expand role-specific policies and add an invitation flow. Provider credentials must be encrypted in application code before persistence.
