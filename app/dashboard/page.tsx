import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TaskFlowWorkspace from "./workspace-client";

type Pack = "personal" | "product_manager" | "ecommerce" | "clinic_ops" | "legal_ops";

export default async function DashboardPage() {
  const supabase = await createClient();
  if (!supabase) {
    return <main className="auth-wrap"><section className="auth-card"><Link href="/" className="brand">XURELY<span>.</span></Link><h1 style={{fontSize:28}}>Connect your database</h1><p className="muted">Add the Supabase URL and publishable key to enable authentication and the workspace.</p><Link className="btn btn-primary" href="/">Back to site</Link></section></main>;
  }

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const userId = typeof data.claims.sub === "string" ? data.claims.sub : "";
  if (!userId) redirect("/login");
  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";

  let { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id,name,workflow_pack")
    .eq("owner_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!workspace && !error) {
    const created = await supabase.from("workspaces").insert({
      name: "Personal workspace",
      workspace_type: "personal",
      workflow_pack: "personal",
      owner_id: userId,
    }).select("id,name,workflow_pack").single();
    workspace = created.data;
    error = created.error;
    if (workspace) {
      await supabase.from("notification_preferences").upsert({
        workspace_id: workspace.id,
        timezone: "Asia/Kolkata",
        daily_digest_enabled: true,
        daily_digest_time: "07:00",
      }, { onConflict: "workspace_id", ignoreDuplicates: true });
    }
  }

  if (error || !workspace) {
    return <main className="auth-wrap"><section className="auth-card"><Link href="/" className="brand">XURELY<span>.</span></Link><h1 style={{fontSize:28}}>Workspace setup needed</h1><p className="muted">TaskFlow could not load or create your workspace. Check the latest database migration and try again.</p><p className="error">{error?.message || "Workspace not available."}</p><Link className="btn btn-primary" href="/dashboard">Retry</Link></section></main>;
  }

  return <TaskFlowWorkspace
    workspaceId={workspace.id}
    workspaceName={workspace.name}
    userId={userId}
    email={email}
    initialPack={(workspace.workflow_pack || "personal") as Pack}
  />;
}
