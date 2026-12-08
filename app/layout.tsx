import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Xurely TaskFlow — Durable AI Execution",
  description:
    "Connect your own AI models. Assign tasks once. TaskFlow handles queues, quota-aware recovery and background execution.",
  applicationName: "Xurely TaskFlow",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
