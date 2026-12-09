import Link from "next/link";

export const metadata = {
  title: "Why Xurely TaskFlow — Compare AI execution platforms",
  description: "See how Xurely TaskFlow is positioned alongside Temporal, Inngest and Trigger.dev for durable AI task execution."
};

const competitors = [
  { name: "Temporal", focus: "General-purpose durable execution for complex, long-running workflows.", approach: "Workflow and activity code with SDKs across multiple languages.", pricing: "Usage-based actions and storage.", bestFor: "Teams building mission-critical workflow infrastructure.", href: "https://temporal.io/pricing" },
  { name: "Inngest", focus: "Event-driven durable functions, background jobs and AI workflows.", approach: "Functions and durable steps integrated into an application.", pricing: "Cloud tiers based on executions and platform capacity.", bestFor: "Product teams adding reliable event-driven work to an app.", href: "https://www.inngest.com/pricing" },
  { name: "Trigger.dev", focus: "Durable background tasks and AI agents, with a strong TypeScript developer experience.", approach: "TypeScript tasks, queues, retries and run observability.", pricing: "Cloud plans with included compute credits and usage limits.", bestFor: "TypeScript teams running long-lived jobs and agent workflows.", href: "https://trigger.dev/pricing" },
  { name: "Xurely TaskFlow", focus: "A focused control plane for persistent AI tasks and model-provider operations.", approach: "Bring your own provider account, choose authorized models and manage work from one execution workspace.", pricing: "Flat monthly execution-infrastructure plans; model usage is billed by your provider.", bestFor: "Individuals and developers who want a straightforward AI-task execution layer.", href: "/" }
];

export default function ComparePage() {
  return (
    <main>
      <header className="shell nav">
        <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
        <nav className="navlinks" aria-label="Main navigation">
          <Link href="/#product">Product</Link><Link href="/compare">Compare</Link><Link href="/blog">Field notes</Link><Link href="/#pricing">Pricing</Link>
        </nav>
        <div className="nav-actions"><Link className="btn btn-secondary" href="/login">Sign in</Link><Link className="btn btn-primary" href="/signup?type=developer">Get started ↗</Link></div>
      </header>
      <section className="hero compare-hero">
        <div className="shell">
          <div className="eyebrow"><i className="dot"/> WHY XURELY</div>
          <h1>Less platform math.<br/><span className="lime">More focus on the work.</span></h1>
          <p className="lead">Temporal, Inngest and Trigger.dev solve important durable-execution problems. Xurely is taking a narrower, AI-task-first approach: bring your own model accounts and pay separately for the execution layer.</p>
        </div>
      </section>
      <section className="section shell">
        <div className="comparison-intro"><div><div className="eyebrow">A DIFFERENT STARTING POINT</div><h2>Choose the tool around the work you need to run.</h2><p>These products overlap, but they are not identical substitutes. The comparison below summarizes their publicly described focus and pricing approach; it is not a performance benchmark or exhaustive feature audit.</p></div></div>
        <div className="comparison-wrap">
          <table className="comparison-table">
            <thead><tr><th>Platform</th><th>Primary focus</th><th>How you build</th><th>Pricing approach</th><th>Often a fit for</th></tr></thead>
            <tbody>
              {competitors.map((item) => <tr key={item.name} className={item.name === "Xurely TaskFlow" ? "xurely-row" : ""}>
                <th scope="row"><a href={item.href} target={item.name === "Xurely TaskFlow" ? undefined : "_blank"} rel="noreferrer">{item.name} ↗</a>{item.name === "Xurely TaskFlow" && <span className="you-label">OUR APPROACH</span>}</th>
                <td>{item.focus}</td><td>{item.approach}</td><td>{item.pricing}</td><td>{item.bestFor}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="comparison-footnote">Competitor descriptions are based on their public product pages and documentation, accessed December 2026. Product capabilities, plans and prices can change. Check each vendor&apos;s current documentation before making a decision.</p>
      </section>
      <section className="section compare-band">
        <div className="shell">
          <div className="section-head"><div className="eyebrow">THE XURELY DIFFERENCE</div><h2>Four principles behind TaskFlow.</h2><p>Our point of view is deliberately simple. Model choice belongs to you; the platform should make execution easier to operate.</p></div>
          <div className="cards">
            <article className="feature"><div className="feature-icon">01</div><h3>Your provider accounts</h3><p>Connect the model providers you choose. You control their accounts, limits and billing relationship.</p></article>
            <article className="feature"><div className="feature-icon">02</div><h3>No token markup</h3><p>TaskFlow&apos;s subscription is for execution infrastructure. Model usage is billed directly by your chosen provider.</p></article>
            <article className="feature"><div className="feature-icon">03</div><h3>AI-task-first design</h3><p>Product direction centered on queues, task state, provider-aware retries, approved fallbacks and concise digests.</p></article>
            <article className="feature"><div className="feature-icon">04</div><h3>Clear plans</h3><p>Choose a monthly capacity tier based on projects, concurrency, team size, channels and history retention.</p></article>
          </div>
        </div>
      </section>
      <section className="section shell">
        <div className="early-access-note"><strong>Transparent about our stage</strong><p>Xurely TaskFlow is in early access. The marketing site, account foundation and database are live; the durable worker, provider adapters, encrypted credential vault and chat integrations are still being implemented. This page describes our product direction, not a claim that every capability is available today.</p></div>
        <div className="cta"><h2>Try the execution layer built around your AI stack.</h2><p>Choose the path that matches how you work.</p><div className="cta-actions"><Link href="/signup?type=developer" className="btn">I’m a developer ↗</Link><Link href="/signup?type=individual" className="btn">I’m an individual ↗</Link></div></div>
      </section>
      <footer className="shell footer"><Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link><span>© {new Date().getFullYear()} Xurely. Get it done.</span><Link href="/blog">Field notes</Link></footer>
    </main>
  );
}