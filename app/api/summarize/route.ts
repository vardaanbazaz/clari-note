import { createClient } from "@/lib/supabase/server"
import { summarizeNote } from "@/lib/summarize"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { noteId, content, summaryType = "auto" } = await request.json()

    const result = await summarizeNote({ supabase, userId: user.id, noteId, content, summaryType })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json({
      summary: result.summary,
      summaryType: result.summaryType,
      processingTime: result.processingTime,
      summaryId: result.summaryId,
    })
  } catch (error) {
    console.error("Summarization error:", error)
    return NextResponse.json({ error: "Failed to generate summary. Please try again." }, { status: 500 })
  }
}
