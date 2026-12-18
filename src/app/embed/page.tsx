"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function EmbedDocsPage() {
  const [copied, setCopied] = useState(false);

  const snippet = `<div id="tokentrim-widget"></div>
<script src="https://tokentrim-bay.vercel.app/widget.js" async></script>`;

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-10 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Bonus Feature · Distribution Loop
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Embeddable LLM Savings Widget
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Drop this snippet into any developer blog post, Substack, or documentation page.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            ← Back to App
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              HTML Embed Snippet
            </h2>
            <button
              type="button"
              onClick={copySnippet}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Snippet
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs font-mono text-emerald-300">
            {snippet}
          </pre>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Live Preview</h2>
          <iframe
            title="TokenTrim Embeddable Calculator Preview"
            src="/embed/widget-frame"
            className="h-[340px] w-full rounded-2xl border border-slate-200 bg-white"
          />
        </div>
      </main>
    </div>
  );
}
