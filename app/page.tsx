import Link from "next/link";
import { blogPosts } from "@/lib/blog";

const features = [
  ["01", "Persistent task state", "A task should keep its progress when a browser closes, a process restarts or a provider interrupts a run."],
  ["02", "Bring your own models", "Connect the providers you choose. Keep model accounts, API keys and usage billing under your control."],
  ["03", "Quota-aware recovery", "Distinguish rate limits, exhausted quotas, billing errors and transient failures before deciding what happens next."],
  ["04", "Approved fallbacks", "Choose which providers may be used as fallbacks. Never silently switch to an account you have not authorized."],
  ["05", "Useful run history", "See attempts, checkpoints, provider responses and the final outcome instead of guessing what happened."],
  ["06", "Chat and developer access", "A focused web workspace, with API, CLI and messaging workflows planned as the execution platform rolls out."]
] as const;

const providers = [
  { name: "OpenAI", models: "GPT models", icon: "/providers/openai.svg" },
  { name: "Anthropic", models: "Claude models", icon: "/providers/anthropic.svg" },
  { name: "Google", models: "Gemini models", icon: "/providers/gemini.svg" },
  { name: "Groq", models: "GroqCloud", icon: "/providers/groq.svg" },
  { name: "Mistral", models: "Mistral models", icon: "/providers/mistral.svg" },
  { name: "OpenRouter", models: "Multi-provider access", icon: "/providers/openrouter.svg" }
] as const;

const plans = [
  { audience: "FOR INDIVIDUALS", name: "Individual", price: "$10", desc: "For independent developers, creators and AI enthusiasts.", features: ["1 project", "2 concurrent executions", "1 team member", "1 communication channel", "Daily brief, reminders and shopping lists", "API and CLI access", "7-day execution history"] },
  { audience: "FOR PROFESSIONALS", name: "Professional", price: "$29", desc: "For freelancers, consultants, engineers and small studios.", features: ["5 projects", "10 concurrent executions", "3 team members", "1 communication channel", "API, CLI and webhooks", "Advanced model routing", "30-day execution history"], featured: true },
  { audience: "FOR ORGANIZATIONS", name: "Organization", price: "$79", desc: "For startups, engineering teams and growing businesses.", features: ["20 projects", "25 concurrent executions", "10 team members", "1 communication channel", "Shared queues and workspaces", "Permissions and audit logs", "90-day execution history"] },
  { audience: "FOR GROWING TEAMS", name: "Organization Scale", price: "$149", desc: "For larger teams running production AI workflows.", features: ["50 projects", "50 concurrent executions", "25 team members", "1 communication channel", "Advanced access controls", "Centralized workspace management", "180-day execution history"] }
] as const;

function Logo() {
  return <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>;
}

export default function HomePage() {
  return (
    <main>
      <header className="shell nav">
        <Logo />
        <nav className="navlinks" aria-label="Main navigation">
          <a href="#product">Product</a><a href="#use-cases">Use cases</a><a href="#models">Models</a><Link href="/compare">Why Xurely</Link><Link href="/blog">Field notes</Link><a href="#pricing">Pricing</a>
        </nav>
        <div className="nav-actions">
          <Link className="btn btn-secondary" href="/login">Sign in</Link>
          <Link className="btn btn-primary" href="/signup">Get started ↗</Link>
        </div>
      </header>

      <section className="hero grid-bg">
        <div className="shell">
          <div className="eyebrow"><i className="dot"/> DURABLE AI EXECUTION INFRASTRUCTURE</div>
          <h1>Your AI models.<br/><span className="lime">Your rules.</span> Work that keeps moving.</h1>
          <p className="lead">A focused execution layer for persistent AI tasks. Bring your own provider accounts, keep model billing direct and manage your work from one place.</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/signup?type=developer">For developers ↗</Link>
            <Link className="btn btn-secondary" href="/signup?type=individual">For individuals</Link>
          </div>
          <p className="small-note">Plans from $10/month · Your provider bills you directly · No token markup</p>

          <div className="console" aria-label="Illustrative TaskFlow dashboard preview">
            <div className="console-top">
              <div><div className="console-title">⌘ taskflow / execution overview</div><span className="muted">Workspace / illustrative preview</span></div>
              <span className="status">● PRODUCT PREVIEW · SAMPLE DATA</span>
            </div>
            <div className="stats">
              { [["04","Running"],["12","Queued"],["03","Waiting"],["27","Completed"]].map(([n,l]) => <div className="stat" key={l}><strong>{n}</strong><span>{l}</span></div>) }
            </div>
            <div className="console-grid">
              <div className="panel">
                <h3 className="section-label">Example task queue</h3>
                {[["Research and analyse competitors","research-agent",72],["Build API integration","backend-project",46],["Generate technical documentation","docs-agent",88]].map(([name,project,p]) => <div className="task" key={name as string}><div className="task-head"><span>{name}</span><span className="pill pill-ok">EXAMPLE</span></div><div className="task-meta"><span>{project}</span><span>{p}%</span></div><div className="progress"><i style={{width:`${p}%`}}/></div></div>)}
              </div>
              <div className="panel">
                <h3 className="section-label">Example provider state</h3>
                {[["OpenAI","AVAILABLE","pill-ok"],["Claude","RATE LIMITED","pill-warn"],["Gemini","AVAILABLE","pill-ok"],["Groq","WAITING","pill-warn"]].map(([n,s,c]) => <div className="provider" key={n}><span>{n}</span><span className={`pill ${c}`}>{s}</span></div>)}
                <div style={{borderTop:"1px solid var(--line)",paddingTop:13,marginTop:8}}>
                  <span className="muted">RETRY TIMING</span>
                  <div style={{fontSize:21,fontWeight:850,color:"var(--lime)",marginTop:4}}>Provider-aware</div>
                  <span className="muted">Respect retry guidance and approved fallbacks</span>
                </div>
              </div>
            </div>
          </div>
          <p className="small-note" style={{marginTop:9}}>Illustrative interface only. Queue counts, progress and provider states are sample data, not live execution metrics.</p>
        </div>
      </section>

      <section className="provider-section shell" id="models">
        <div className="provider-heading"><div className="eyebrow">BRING YOUR OWN MODEL</div><h2>Use the models you already trust.</h2><p>Provider names shown for planned integrations. Availability will be confirmed in the product as each adapter is released.</p></div>
        <div className="provider-grid">
          {providers.map((provider) => <div className="provider-card" key={provider.name}><div className="provider-logo"><img src={provider.icon} alt={`${provider.name} logo`} /></div><div><strong>{provider.name}</strong><span>{provider.models}</span></div></div>)}
        </div>
        <p className="small-note provider-trademark-note">All provider names and logos are trademarks of their respective owners. Their appearance does not imply endorsement or a live integration.</p>
      </section>

      <section className="section shell signup-paths" id="start">
        <div className="section-head"><div className="eyebrow">PICK YOUR STARTING POINT</div><h2>Simple for individuals. Flexible for developers.</h2><p>Choose a signup path that matches how you want to use TaskFlow. You can change your plan as your workload grows.</p></div>
        <div className="path-grid">
          <article className="path-card">
            <div className="path-icon">{"</>"}</div><span className="path-kicker">BUILD WITH TASKFLOW</span><h3>I&apos;m a developer</h3>
            <p>Bring your own API keys, organise AI work by project and build around an execution layer that is designed for retries, checkpoints and provider choice.</p>
            <ul><li>Developer-first setup</li><li>API and CLI-oriented plans</li><li>Clear separation of platform and model costs</li></ul>
            <Link className="btn btn-primary" href="/signup?type=developer">Create developer account ↗</Link>
          </article>
          <article className="path-card path-card-alt">
            <div className="path-icon">✳</div><span className="path-kicker">GET WORK OFF YOUR PLATE</span><h3>I&apos;m an individual</h3>
            <p>Start with a personal workspace. You do not need to design a workflow engine or manage infrastructure just to organise repeatable AI work.</p>
            <ul><li>Personal workspace</li><li>Choose your preferred AI provider</li><li>Upgrade when your needs grow</li></ul>
            <Link className="btn btn-secondary" href="/signup?type=individual">Create individual account ↗</Link>
          </article>
        </div>
      </section>

      <section className="section shell" id="use-cases">
        <div className="section-head"><div className="eyebrow">START WITH THE WORK YOU ALREADY DO</div><h2>One execution layer. Everyday life and professional operations.</h2><p>Choose a starter workflow pack. TaskFlow keeps the tasks, due dates and operational context together while you connect the APIs and services you already use.</p></div>
        <div className="cards">
          <article className="feature"><div className="feature-icon">01</div><h3>Individuals</h3><p>Daily in-app brief, tasks, reminders, recurring personal admin and shopping lists. These core workspace features are available in the MVP.</p></article>
          <article className="feature"><div className="feature-icon">02</div><h3>Product Managers</h3><p>Sprint follow-ups, blockers, customer feedback actions and release-readiness checklists. Jira, Linear and other APIs remain customer-connected integrations.</p></article>
          <article className="feature"><div className="feature-icon">03</div><h3>E-commerce teams</h3><p>Store-health checklists, inventory and catalogue follow-ups, payment incident tracking and deployment tasks. Store APIs are supplied by the customer.</p></article>
          <article className="feature"><div className="feature-icon">04</div><h3>Clinics</h3><p>Non-clinical appointment administration, staff operations and follow-up checklists. No diagnosis, treatment recommendations or patient-data integrations in this MVP.</p></article>
          <article className="feature"><div className="feature-icon">05</div><h3>Lawyers</h3><p>Matter checklists, calendar deadlines and document follow-ups. TaskFlow provides operational workflow support only—not legal advice, filings or legal research.</p></article>
          <article className="feature"><div className="feature-icon">06</div><h3>Bring your own APIs</h3><p>TaskFlow supplies the orchestration layer. You own the API accounts, credentials, usage charges and permissions for the services you connect.</p></article>
        </div>
        <p className="small-note" style={{textAlign:"center",marginTop:16}}>Professional workflow packs are starter templates. External API sync, scheduled notifications and autonomous execution are not represented as live features.</p>
      </section>

      <section className="section shell" id="product">
        <div className="section-head"><div className="eyebrow">THE EXECUTION CONTROL PLANE</div><h2>Stop babysitting the workflow.</h2><p>TaskFlow is being built around the operational work that happens after you submit a prompt: state, retries, provider limits, approvals and clear outcomes.</p></div>
        <div className="cards">{features.map(([n,title,body]) => <article className="feature" key={title}><div className="feature-icon">{n}</div><h3>{title}</h3><p>{body}</p></article>)}</div>
      </section>

      <section className="section workflow-band" id="workflow">
        <div className="shell">
          <div className="section-head"><div className="eyebrow">HOW IT IS DESIGNED TO WORK</div><h2>Assign once. Execute until done.</h2><p>A clear workflow for work that may take longer than a single model response or browser session.</p></div>
          <div className="steps">{[["01","Connect your providers","Add provider credentials securely and decide which providers are allowed for each task."],["02","Define the task","Set the goal, context, priority and acceptance criteria before execution."],["03","Track progress","Inspect checkpoints, retries, provider state and the task's full history."],["04","Review the outcome","Get a concise result summary, with the detailed run history available in your workspace."]].map(([n,t,d]) => <article className="step" key={n}><b>STEP {n}</b><h3>{t}</h3><p>{d}</p></article>)}</div>
        </div>
      </section>

      <section className="section shell">
        <div className="comparison-teaser">
          <div><div className="eyebrow">WHY XURELY</div><h2>Not another token bundle.</h2><p>Temporal, Inngest and Trigger.dev solve different durable-workflow problems. See where TaskFlow fits: customer-owned model accounts, direct provider billing and a simple monthly execution-infrastructure plan.</p></div>
          <Link href="/compare" className="btn btn-primary">Compare Xurely ↗</Link>
        </div>
      </section>

      <section className="section workflow-band" id="pricing">
        <div className="shell">
          <div className="section-head"><div className="eyebrow">SIMPLE. PREDICTABLE. DEVELOPER-FRIENDLY.</div><h2>Pay for execution infrastructure.<br/><span className="lime">Pay your own providers for AI.</span></h2><p>One communication channel is included in every plan. Each additional WhatsApp, Telegram, Slack or Discord channel is $5/month. The web dashboard is not a paid channel.</p></div>
          <div className="pricing">{plans.map((p) => <article key={p.name} className={`price-card ${"featured" in p && p.featured ? "featured" : ""}`}><span className="plan-audience">{p.audience}</span><h3>{p.name}</h3><div className="price">{p.price}<small> /mo</small></div><p className="plan-desc">{p.desc}</p><ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul><div className="addon">+ $5/month per additional channel</div><Link className={`btn ${"featured" in p && p.featured ? "btn-primary" : "btn-secondary"}`} style={{marginTop:16}} href={`/signup?type=${p.name === "Individual" ? "individual" : "developer"}`}>Choose {p.name}</Link></article>)}</div>
          <p className="pricing-note">Plan limits describe the intended service tiers. Model-provider usage is separate and charged by the provider you connect. Fair-use limits apply to active execution capacity.</p>
        </div>
      </section>

      <section className="section shell" id="field-notes">
        <div className="section-head"><div className="eyebrow">FIELD NOTES</div><h2>Build a better mental model for AI work.</h2><p>Short, practical reads from the Xurely team.</p></div>
        <div className="blog-grid blog-preview-grid">
          {blogPosts.map((post) => <article className="blog-card" key={post.slug}><div className="blog-card-top"><span className="blog-category">{post.category}</span><span className="muted">{post.readTime}</span></div><h3><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3><p>{post.excerpt}</p><div className="blog-card-bottom"><span>{post.publishedAt}</span><Link className="text-link" href={`/blog/${post.slug}`}>Read ↗</Link></div></article>)}
        </div>
        <div className="center-action"><Link className="btn btn-secondary" href="/blog">Explore all field notes ↗</Link></div>
      </section>

      <section className="section shell"><div className="cta"><h2>Your models. Your workflows. Your rules.</h2><p>Choose a starting point and get your TaskFlow workspace set up.</p><div className="cta-actions"><Link href="/signup?type=developer" className="btn">I&apos;m a developer ↗</Link><Link href="/signup?type=individual" className="btn">I&apos;m an individual ↗</Link></div></div></section>

      <footer className="shell footer"><Logo/><span>© {new Date().getFullYear()} Xurely. Get it done.</span><div className="footer-links"><Link href="/compare">Why Xurely</Link><Link href="/blog">Field notes</Link><a href="mailto:hello@xurely.co">Contact</a></div></footer>
    </main>
  );
}