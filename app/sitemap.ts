import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://taskflow.xurely.co";
  return [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: \`\${base}/compare\`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: \`\${base}/blog\`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: \`\${base}/login\`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: \`\${base}/signup\`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.4 },
    ...blogPosts.map((post) => ({ url: \`\${base}/blog/\${post.slug}\`, lastModified: new Date("2026-12-09"), changeFrequency: "monthly" as const, priority: 0.6 }))
  ];
}