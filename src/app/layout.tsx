import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://tokentrim.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "TokenTrim by Meterline — Free LLM API Cost Optimizer",
    template: "%s | TokenTrim by Meterline",
  },
  description:
    "Audit your LLM API spend in 30 seconds. See exact savings from model downgrades, prompt caching, 24h batching, and smart routing — no login required.",
  openGraph: {
    title: "TokenTrim by Meterline — Free LLM API Cost Optimizer",
    description:
      "Stop paying frontier prices for classifier prompts. Instant deterministic LLM cost audit across 7 providers.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim by Meterline — Free LLM API Cost Optimizer",
    description:
      "Stop paying frontier prices for classifier prompts. Instant deterministic LLM cost audit across 7 providers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
