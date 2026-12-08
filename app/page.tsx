import Link from "next/link";

const features = [
  ["01", "Persistent execution queue", "Tasks stay queued, ordered and recoverable through browser closures, worker restarts and provider interruptions."],
  ["02", "Bring your own models", "Connect your own OpenAI, Anthropic, Gemini, Groq, Mistral or OpenRouter credentials. Choose free or paid provider accounts."],
  ["03", "Quota-aware recovery", "Classify rate limits, exhausted quotas, billing errors and transient failures. Use an authorised fallback or wait for the next eligible retry."],
  ["04", "Checkpoints and run history", "Resume from saved progress instead of starting over. Inspect attempts, logs, output summaries and task verification."],
  ["05", "WhatsApp and Telegram", "Send tasks from chat and receive compact completion digests, queue summaries and important alerts."],
  ["06", "Developer access", "Submit and manage executions using API, CLI and webhooks. Keep the web console as your control plane."],
];

const plans = [
  { audience:"FOR INDIVIDUALS", name:"Individual", price:"$10", desc:"For individual developers, creators and AI enthusiasts.", features:["1 project","2 concurrent executions","1 team member","1 communication channel","API and CLI access","7-day execution history"] },
  { audience:"FOR PROFESSIONALS", name:"Professional", price:"$29", desc:"For freelancers, consultants, engineers and small studios.", features:["5 projects","10 concurrent executions","3 team members","1 communication channel","API, CLI and webhooks","Advanced model routing","30-day execution history"], featured:true },
  { audience:"FOR ORGANIZATIONS", name:"Organization", price:"$79", desc:"For startups, engineering teams and growing businesses.", features:["20 projects","25 concurrent executions","10 team members","1 communication channel","Shared queues and workspaces","Permissions and audit logs","90-day execution history"] },
  { audience:"FOR GROWING ENTERPRISES", name:"Organization Scale", price:"$149", desc:"For larger teams running production AI workflows.", features:["50 projects","50 concurrent executions","25 team members","1 communication channel","Advanced access controls","Centralized workspace management","180-day execution history"] },
];

function Logo() {
  return <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>;
}

export default function HomePage() {
  return (
    <main>
      <header className="shell nav">
        <Logo />
        <nav className="navlinks" aria-label="Main navigation">
          <a href="#product">Product</a><a href="#workflow">How it works</a><a href="#pricing">Pricing</a><a href="#developers">Developers</a>
        </nav>
        <div style={{display:"flex",gap:9,alignItems:"center"}}>
          <Link className="btn btn-secondary" href="/login">Sign in</Link>
          <Link className="btn btn-primary" href="/signup">Get started ↗</Link>
        </div>
      </header>

      <section className="hero grid-bg">
        <div className="shell">
          <div className="eyebrow"><i className="dot"/> DURABLE AI EXECUTION INFRASTRUCTURE</div>
          <h1>Your AI models. <span className="lime">Your rules.</span><br/>Execution that doesn&apos;t stop.</h1>
          <p className="lead">Connect your own AI models. Assign tasks once. TaskFlow handles the queue, provider limits, recovery and background execution until the work is done.</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/signup">Start building ↗</Link>
            <a className="btn btn-secondary" href="#product">Explore the platform</a>
          </div>
          <p className="small-note">From $10/month · Bring your own model accounts · No token markup</p>

          <div className="console" aria-label="Illustrative TaskFlow dashboard preview">
            <div className="console-top">
              <div><div className="console-title">⌘ taskflow / execution overview</div><span className="muted">Workspace / production</span></div>
              <span className="status">● SYSTEM OPERATIONAL · SAMPLE DATA</span>
            </div>
            <div className="stats">
              {[["04","Running"],["12","Queued"],["03","Waiting"],["27","Completed"]].map(([n,l])=><div className="stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}
            </div>
            <div className="console-grid">
              <div className="panel">
                <h3 className="section-label">Active executions</h3>
                {[["Research and analyse competitors","research-agent",72],["Build API integration","backend-project",46],["Generate technical documentation","docs-agent",88]].map(([name,project,p])=><div className="task" key={name as string}><div className="task-head"><span>{name}</span><span className="pill pill-ok">RUNNING</span></div><div className="task-meta"><span>{project}</span><span>{p}%</span></div><div className="progress"><i style={{width:`${p}%`}}/></div></div>)}
              </div>
              <div className="panel">
                <h3 className="section-label">Provider status</h3>
                {[["OpenAI","AVAILABLE","pill-ok"],["Claude","RATE LIMITED","pill-warn"],["Gemini","AVAILABLE","pill-ok"],["Groq","WAITING","pill-warn"]].map(([n,s,c])=><div className="provider" key={n}><span>{n}</span><span className={`pill ${c}`}>{s}</span></div>)}
                <div style={{borderTop:"1px solid var(--line)",paddingTop:13,marginTop:8}}>
                  <span className="muted">NEXT KNOWN REFRESH</span>
                  <div style={{fontSize:25,fontWeight:850,color:"var(--lime)",marginTop:4}}>10:30 AM</div>
                  <span className="muted">Claude · retry scheduled 10:32 AM</span>
                </div>
              </div>
            </div>
          </div>
          <p className="small-note" style={{marginTop:9}}>Illustrative dashboard. Execution metrics and provider statuses shown are sample data.</p>
        </div>
      </section>

      <section className="section shell" id="product">
        <div className="section-head"><div className="eyebrow">THE EXECUTION CONTROL PLANE</div><h2>Stop babysitting your AI.</h2><p>TaskFlow sits between your instructions and the models doing the work. Your provider accounts stay yours. We keep execution organised and moving.</p></div>
        <div className="cards">{features.map(([n,title,body])=><article className="feature" key={title}><div className="feature-icon">{n}</div><h3>{title}</h3><p>{body}</p></article>)}</div>
      </section>

      <section className="section" id="workflow" style={{background:"#0e1310",borderTop:"1px solid var(--line)",borderBottom:"1px solid var(--line)"}}>
        <div className="shell">
          <div className="section-head"><div className="eyebrow">HOW IT WORKS</div><h2>Assign once. Execute until done.</h2><p>Persistent execution means a task can survive quota limits, interrupted providers and closed browser tabs.</p></div>
          <div className="steps">{[["01","Connect your providers","Add your own model keys and configure model order, fallback permissions and spending limits."],["02","Submit a task","Set the goal, context, priority and acceptance criteria through the web, chat, API or CLI."],["03","Let TaskFlow execute","Queue, checkpoint, classify provider failures and resume when a configured model is available."],["04","Get a concise digest","Receive completion summaries and daily queue/quota reports in WhatsApp or Telegram."]].map(([n,t,d])=><article className="step" key={n}><b>STEP {n}</b><h3>{t}</h3><p>{d}</p></article>)}</div>
        </div>
      </section>

      <section className="section shell" id="developers">
        <div className="section-head"><div className="eyebrow">BYO MODEL · BYO BILLING</div><h2>Your keys. Your providers. Your choice.</h2><p>Choose free or paid plans directly with your providers. TaskFlow manages orchestration; model usage is billed by the provider to you.</p></div>
        <div className="cards">
          {[["OpenAI","Official API credentials"],["Anthropic","Claude models"],["Google Gemini","Gemini API"],["Groq","Fast inference API"],["Mistral","Mistral API"],["OpenRouter","Multi-provider routing"]].map(([n,d])=><article className="feature" key={n}><div className="feature-icon">↗</div><h3>{n}</h3><p>{d}</p></article>)}
        </div>
        <p className="small-note" style={{textAlign:"center",marginTop:14}}>Provider logos and model availability will be confirmed as integrations are implemented. No credentials are collected in this landing-page preview.</p>
      </section>

      <section className="section" id="pricing" style={{background:"#0e1310",borderTop:"1px solid var(--line)"}}>
        <div className="shell">
          <div className="section-head"><div className="eyebrow">SIMPLE. PREDICTABLE. DEVELOPER-FRIENDLY.</div><h2>Pay for execution infrastructure.<br/><span className="lime">Pay your own providers for AI.</span></h2><p>Choose the capacity that fits you. One communication channel is included; each additional channel is $5/month.</p></div>
          <div className="pricing">{plans.map(p=><article key={p.name} className={`price-card ${p.featured?"featured":""}`}><span className="plan-audience">{p.audience}</span><h3>{p.name}</h3><div className="price">{p.price}<small> /mo</small></div><p className="plan-desc">{p.desc}</p><ul>{p.features.map(f=><li key={f}>{f}</li>)}</ul><div className="addon">+ $5/month per additional channel</div><Link className={`btn ${p.featured?"btn-primary":"btn-secondary"}`} style={{marginTop:16}} href="/signup">Choose {p.name}</Link></article>)}</div>
        </div>
      </section>

      <section className="section shell"><div className="cta"><h2>Your models. Your workflows. Always moving.</h2><p>Connect your providers and give your tasks a persistent execution layer.</p><Link href="/signup" className="btn">Get started with TaskFlow ↗</Link></div></section>

      <footer className="shell footer"><Logo/><span>© {new Date().getFullYear()} Xurely. Get it done.</span><span>Durable AI execution infrastructure.</span></footer>
    </main>
  );
}
