import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"
import type { createClient } from "@/lib/supabase/server"

// Server-only helper. Deliberately NOT a "use server" module: exporting this from
// one would expose it as a client-callable action that trusts the caller's userId.

type SupabaseClient = ReturnType<typeof createClient>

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

  // Check user's subscription limits
  const { data: profile } = await supabase.from("profiles").select("subscription_tier").eq("id", userId).single()

  // Check monthly usage
  const currentMonth = new Date().toISOString().slice(0, 7)
  const { data: usage } = await supabase
    .from("usage_tracking")
    .select("summaries_generated")
    .eq("user_id", userId)
    .eq("month_year", currentMonth)
    .single()

  const currentUsage = usage?.summaries_generated || 0
  const limits = {
    free: 20,
    pro: 200,
    premium: -1, // unlimited
  }

  const userLimit = limits[profile?.subscription_tier as keyof typeof limits] || limits.free
  if (userLimit !== -1 && currentUsage >= userLimit) {
    return { ok: false, error: "Monthly summary limit reached. Please upgrade your plan.", status: 429 }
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
    model: openai("gpt-4o-mini"),
    prompt,
    maxTokens: 500,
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
        ai_model: "gpt-4o-mini",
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

  // Update usage tracking
  await supabase.from("usage_tracking").upsert(
    {
      user_id: userId,
      month_year: currentMonth,
      summaries_generated: currentUsage + 1,
    },
    {
      onConflict: "user_id,month_year",
      ignoreDuplicates: false,
    },
  )

  return { ok: true, summary, summaryType, processingTime, summaryId: summaryRecord?.id }
}
