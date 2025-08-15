"use server"

import { createClient } from "@/lib/supabase/server"

export async function generateSummary(noteId: string, summaryType = "auto") {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to generate summaries" }
  }

  try {
    // Get the note content
    const { data: note, error: noteError } = await supabase
      .from("notes")
      .select("content, title")
      .eq("id", noteId)
      .eq("user_id", user.id)
      .single()

    if (noteError || !note) {
      return { error: "Note not found" }
    }

    // Call the summarization API
    const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/summarize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        noteId,
        content: note.content,
        summaryType,
      }),
    })

    const result = await response.json()

    if (!response.ok) {
      return { error: result.error || "Failed to generate summary" }
    }

    return {
      success: true,
      summary: result.summary,
      summaryType: result.summaryType,
      summaryId: result.summaryId,
      processingTime: result.processingTime,
    }
  } catch (error) {
    console.error("Generate summary error:", error)
    return { error: "Failed to generate summary. Please try again." }
  }
}

export async function getSummaries(noteId: string) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in" }
  }

  try {
    const { data: summaries, error } = await supabase
      .from("summaries")
      .select("*")
      .eq("note_id", noteId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      return { error: error.message }
    }

    return { success: true, summaries: summaries || [] }
  } catch (error) {
    console.error("Get summaries error:", error)
    return { error: "Failed to fetch summaries" }
  }
}

export async function deleteSummary(summaryId: string) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in" }
  }

  try {
    const { error } = await supabase.from("summaries").delete().eq("id", summaryId).eq("user_id", user.id)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Delete summary error:", error)
    return { error: "Failed to delete summary" }
  }
}
