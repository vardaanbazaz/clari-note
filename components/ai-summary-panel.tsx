"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Brain, Loader2, Trash2, Clock, Sparkles } from "lucide-react"
import { generateSummary, getSummaries, deleteSummary } from "@/lib/ai-actions"
import { useRouter } from "next/navigation"

interface AISummaryPanelProps {
  noteId: string
  noteContent: string
}

interface Summary {
  id: string
  summary_text: string
  summary_type: string
  ai_model: string
  processing_time: number
  created_at: string
}

export default function AISummaryPanel({ noteId, noteContent }: AISummaryPanelProps) {
  const router = useRouter()
  const [summaries, setSummaries] = useState<Summary[]>([])
  const [loading, setLoading] = useState(false)
  const [summaryType, setSummaryType] = useState("auto")
  const [error, setError] = useState("")

  useEffect(() => {
    loadSummaries()
  }, [noteId])

  const loadSummaries = async () => {
    const result = await getSummaries(noteId)
    if (result.success) {
      setSummaries(result.summaries)
    }
  }

  const handleGenerateSummary = async () => {
    if (!noteContent.trim()) {
      setError("Note content is required to generate a summary")
      return
    }

    setLoading(true)
    setError("")

    const result = await generateSummary(noteId, summaryType)

    if (result.success) {
      await loadSummaries()
      router.refresh()
    } else {
      setError(result.error || "Failed to generate summary")
    }

    setLoading(false)
  }

  const handleDeleteSummary = async (summaryId: string) => {
    if (!confirm("Are you sure you want to delete this summary?")) {
      return
    }

    const result = await deleteSummary(summaryId)
    if (result.success) {
      setSummaries(summaries.filter((s) => s.id !== summaryId))
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getSummaryTypeLabel = (type: string) => {
    const labels = {
      auto: "Auto Summary",
      bullet: "Bullet Points",
      paragraph: "Paragraph",
      key_points: "Key Points",
    }
    return labels[type as keyof typeof labels] || type
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-sans flex items-center">
          <Brain className="h-5 w-5 mr-2 text-primary" />
          AI Summaries
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="bg-destructive/10 border border-destructive/50 text-destructive px-3 py-2 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Generate New Summary */}
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Select value={summaryType} onValueChange={setSummaryType}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto Summary</SelectItem>
                <SelectItem value="bullet">Bullet Points</SelectItem>
                <SelectItem value="paragraph">Paragraph</SelectItem>
                <SelectItem value="key_points">Key Points</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleGenerateSummary} disabled={loading || !noteContent.trim()}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Existing Summaries */}
        <div className="space-y-3">
          {summaries.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <Brain className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No summaries yet</p>
              <p className="text-xs">Generate your first AI summary above</p>
            </div>
          ) : (
            summaries.map((summary) => (
              <Card key={summary.id} className="bg-muted/30">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary" className="text-xs">
                        {getSummaryTypeLabel(summary.summary_type)}
                      </Badge>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Clock className="h-3 w-3 mr-1" />
                        {summary.processing_time}ms
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteSummary(summary.id)}
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm font-serif leading-relaxed mb-2">{summary.summary_text}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{formatDate(summary.created_at)}</span>
                    <span>{summary.ai_model}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
