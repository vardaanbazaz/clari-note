import { generateText } from "ai"
import { google } from "@ai-sdk/google"
import type { createClient } from "@/lib/supabase/server"

// Server-only helper. Deliberately NOT a "use server" module: exporting this from
// one would expose it as a client-callable action that trusts the caller's userId.

// Gemini 3.x uses thinkingLevel (not thinkingBudget); "minimal" is the lowest level, not fully off.
// google() targets the generateContent endpoint (legacy but fully supported), not the Interactions API.
const SUMMARY_MODEL = "gemini-3.5-flash-lite"

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

type SummarizeParams = {
  supabase: SupabaseClient
  userId: string
  noteId?: string
  content: string
  summaryType?: string
}

export type SummarizeResult =
  | { ok: true; summary: string; summaryType: string; processingTime: number; summaryId?: string }
  | { ok: false; error: string; status: number }

export async function summarizeNote({
  supabase,
  userId,
  noteId,
  content,
  summaryType = "auto",
}: SummarizeParams): Promise<SummarizeResult> {
  if (!content) {
    return { ok: false, error: "Content is required", status: 400 }
  }

  // Reserve one summary against the per-user monthly limit and the global daily
  // ceiling before calling Gemini. Both limits live in claim_summary_slot() (see
  // 07-global-summary-ceiling.sql) so clients can't bypass or raise them.
  const { data: slot, error: slotError } = await supabase.rpc("claim_summary_slot")
  if (slotError) {
    console.error("Error claiming summary slot:", slotError)
    return { ok: false, error: "Failed to generate summary. Please try again.", status: 500 }
  }
  if (slot === "user_limit") {
    return {
      ok: false,
      error: "Monthly summary limit reached (20). It resets on the 1st of next month (UTC).",
      status: 429,
    }
  }
  if (slot === "global_limit") {
    return {
      ok: false,
      error: "ClariNote has hit its daily AI summary limit. Please try again tomorrow.",
      status: 429,
    }
  }

  // Generate summary based on type
  let prompt = ""
  switch (summaryType) {
    case "bullet":
      prompt = `Please create a concise bullet-point summary of the following text. Focus on the main points and key information:\n\n${content}`
      break
    case "paragraph":
      prompt = `Please create a concise paragraph summary of the following text, capturing the main ideas and key points:\n\n${content}`
      break
    case "key_points":
      prompt = `Please extract and list the key points from the following text in a clear, organized manner:\n\n${content}`
      break
    default:
      prompt = `Please create a clear and concise summary of the following text, highlighting the most important information:\n\n${content}`
  }

  const startTime = Date.now()

  const { text: summary } = await generateText({
    model: google(SUMMARY_MODEL),
    prompt,
    maxOutputTokens: 500,
    providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" } } },
  })

  const processingTime = Date.now() - startTime

  // Save summary to database if noteId is provided
  let summaryRecord = null
  if (noteId) {
    const { data, error } = await supabase
      .from("summaries")
      .insert({
        note_id: noteId,
        user_id: userId,
        summary_text: summary,
        summary_type: summaryType,
        ai_model: SUMMARY_MODEL,
        processing_time: processingTime,
      })
      .select()
      .single()

    if (error) {
      console.error("Error saving summary:", error)
    } else {
      summaryRecord = data
    }
  }

  return { ok: true, summary, summaryType, processingTime, summaryId: summaryRecord?.id }
}
