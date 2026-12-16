import { NextResponse } from "next/server";
import { detectLlmConfig } from "@/lib/llm-client";
import { isSupabaseConfigured } from "@/lib/store";

export async function GET() {
  const llm = detectLlmConfig();
  return NextResponse.json({
    ok: true,
    aiConfigured: Boolean(llm),
    aiProvider: llm?.provider ?? null,
    dbConfigured: isSupabaseConfigured(),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
  });
}
