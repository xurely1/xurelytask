import Link from "next/link";
import { blogPosts } from "@/lib/blog";

export const metadata = {
  title: "Field Notes — Xurely TaskFlow",
  description: "Practical notes on durable AI execution, model-provider economics and reliable AI workflows."
};

export default function BlogIndexPage() {
  return (
    <main>
      <header className="shell nav">
        <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
        <nav className="navlinks" aria-label="Main navigation">
          <Link href="/#product">Product</Link><Link href="/compare">Compare</Link><Link href="/blog">Field notes</Link><Link href="/#pricing">Pricing</Link>
        </nav>
        <div className="nav-actions"><Link className="btn btn-secondary" href="/login">Sign in</Link><Link className="btn btn-primary" href="/signup?type=individual">Get started ↗</Link></div>
      </header>
      <section className="hero blog-hero">
        <div className="shell">
          <div className="eyebrow"><i className="dot"/> FIELD NOTES / XURELY ENGINEERING</div>
          <h1>Ideas for <span className="lime">work that keeps moving.</span></h1>
          <p className="lead">Practical thinking on durable execution, model choice and building AI workflows that recover gracefully.</p>
        </div>
      </section>
      <section className="section shell blog-list">
        <div className="blog-grid">
          {blogPosts.map((post, index) => (
            <article className={index === 0 ? "blog-card blog-card-featured" : "blog-card"} key={post.slug}>
              <div className="blog-card-top"><span className="blog-category">{post.category}</span><span className="muted">{post.readTime}</span></div>
              <h2><Link href={\`/blog/\${post.slug}\`}>{post.title}</Link></h2>
              <p>{post.excerpt}</p>
              <div className="blog-card-bottom"><span>{post.publishedAt}</span><Link className="text-link" href={\`/blog/\${post.slug}\`}>Read article ↗</Link></div>
            </article>
          ))}
        </div>
      </section>
      <section className="section shell"><div className="cta"><h2>Build for the long run.</h2><p>Give your AI tasks a more dependable place to run.</p><Link href="/signup?type=developer" className="btn">Explore TaskFlow ↗</Link></div></section>
      <footer className="shell footer"><Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link><span>© {new Date().getFullYear()} Xurely. Get it done.</span><Link href="/compare">Why Xurely</Link></footer>
    </main>
  );
}