import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://taskflow.xurely.co"),
  title: {
    default: "Xurely TaskFlow — Durable AI Execution",
    template: "%s | Xurely TaskFlow"
  },
  description: "A focused execution layer for persistent AI tasks. Bring your own model providers, keep AI usage billing direct and manage work from one place.",
  applicationName: "Xurely TaskFlow",
  openGraph: {
    type: "website",
    siteName: "Xurely TaskFlow",
    title: "Xurely TaskFlow — Durable AI Execution",
    description: "Your AI models. Your rules. Work that keeps moving."
  },
  twitter: {
    card: "summary_large_image",
    title: "Xurely TaskFlow — Durable AI Execution",
    description: "A focused execution layer for persistent AI tasks."
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
