import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  if (!supabase) {
    return <main className="auth-wrap"><section className="auth-card"><Link href="/" className="brand">XURELY<span>.</span></Link><h1 style={{fontSize:28}}>Connect your database</h1><p className="muted">Add the Supabase URL and publishable key to enable authentication and the workspace.</p><Link className="btn btn-primary" href="/">Back to site</Link></section></main>;
  }
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) redirect("/login");
  const email = typeof claims.claims.email === "string" ? claims.claims.email : "Signed-in user";

  return <main className="dashboard">
    <aside className="sidebar">
      <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
      <p className="muted" style={{margin:"30px 10px 12px"}}>WORKSPACE</p>
      {["Overview","Projects","Task runs","Queue","Providers","Integrations","API & CLI","Settings"].map((n,i)=><Link key={n} className={`side-link ${i===0?"active":""}`} href="/dashboard">{n}</Link>)}
      <div style={{marginTop:28,padding:"12px 10px",borderTop:"1px solid var(--line)"}}><span className="muted">{email}</span><form action="/auth/signout" method="post"><button className="side-link" style={{background:"transparent",border:0,cursor:"pointer",paddingLeft:0}}>Sign out</button></form></div>
    </aside>
    <section className="dash-main">
      <div className="dash-header"><div><p className="muted">WORKSPACE / OVERVIEW</p><h1>Execution overview</h1><p className="muted">Your persistent AI task control plane.</p></div><span className="status">● ACCOUNT CONNECTED</span></div>
      <div className="stats">{[["00","Running"],["00","Queued"],["00","Waiting"],["00","Completed"]].map(([n,l])=><div className="stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}</div>
      <div className="panel" style={{marginBottom:14}}>
        <h2 className="section-label">Welcome to TaskFlow</h2>
        <p className="muted" style={{lineHeight:1.8}}>Your account is authenticated. The next setup steps are to create your workspace, add model-provider credentials securely, and connect a communication channel. Task execution workers and messaging integrations are not enabled in this starter deployment yet.</p>
        <div className="cards" style={{gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))"}}>
          {[["01","Create a project","Organise work by product, repository or workflow."],["02","Connect a provider","Add your own API credentials; keep secrets server-side."],["03","Connect a channel","Configure WhatsApp or Telegram for task control and daily digests."]].map(([n,t,d])=><div className="feature" key={n}><div className="feature-icon">{n}</div><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </div>
      <div className="panel"><h2 className="section-label">Execution queue</h2><p className="muted">No task runs yet. Queue persistence and background worker integration are the next implementation milestone.</p></div>
    </section>
  </main>;
}
