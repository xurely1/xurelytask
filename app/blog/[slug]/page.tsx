import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/blog";

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  if (!post) return { title: "Article not found — Xurely TaskFlow" };
  return { title: \`\${post.title} — Xurely TaskFlow\`, description: post.excerpt };
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  if (!post) notFound();

  return (
    <main>
      <header className="shell nav">
        <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
        <nav className="navlinks" aria-label="Main navigation">
          <Link href="/#product">Product</Link><Link href="/compare">Compare</Link><Link href="/blog">Field notes</Link><Link href="/#pricing">Pricing</Link>
        </nav>
        <div className="nav-actions"><Link className="btn btn-secondary" href="/login">Sign in</Link><Link className="btn btn-primary" href="/signup?type=individual">Get started ↗</Link></div>
      </header>
      <article className="article-shell">
        <Link href="/blog" className="back-link">← All field notes</Link>
        <div className="article-meta"><span className="blog-category">{post.category}</span><span>{post.publishedAt}</span><span>{post.readTime}</span></div>
        <h1>{post.title}</h1>
        <p className="article-excerpt">{post.excerpt}</p>
        <div className="article-rule"/>
        <div className="article-body">
          {post.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            </section>
          ))}
        </div>
        <div className="article-cta"><span className="eyebrow">XURELY TASKFLOW</span><h2>Assign once. Execute until done.</h2><p>Explore a focused execution layer for your AI workflows.</p><Link href="/signup?type=developer" className="btn btn-primary">Get early access ↗</Link></div>
      </article>
      <footer className="shell footer"><Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link><span>© {new Date().getFullYear()} Xurely. Get it done.</span><Link href="/compare">Why Xurely</Link></footer>
    </main>
  );
}