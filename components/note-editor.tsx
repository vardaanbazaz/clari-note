"use client"

import { useState, useEffect } from "react"
import { useActionState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Save, Brain, Upload, Star, Folder, Tag, Loader2 } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createNote, updateNote } from "@/lib/note-actions"
import { generateSummary } from "@/lib/ai-actions"

interface NoteEditorProps {
  folders: any[]
  note?: any
  isEditing?: boolean
}

export default function NoteEditor({ folders, note, isEditing = false }: NoteEditorProps) {
  const router = useRouter()
  const [title, setTitle] = useState(note?.title || "")
  const [content, setContent] = useState(note?.content || "")
  const [selectedFolder, setSelectedFolder] = useState(note?.folder_id || "default")
  const [tags, setTags] = useState<string[]>(note?.tags || [])
  const [newTag, setNewTag] = useState("")
  const [isFavorite, setIsFavorite] = useState(note?.is_favorite || false)
  const [aiLoading, setAiLoading] = useState(false)

  const [createState, createAction] = useActionState(createNote, null)
  const [updateState, updateAction] = useActionState(isEditing ? updateNote.bind(null, note?.id) : createNote, null)

  const state = isEditing ? updateState : createState
  const action = isEditing ? updateAction : createAction

  useEffect(() => {
    if (state?.success) {
      if (isEditing) {
        // Stay on the same page for updates
        return
      } else if (state.noteId) {
        // Redirect to the new note for creates
        router.push(`/dashboard/note/${state.noteId}`)
      } else {
        // Fallback to dashboard
        router.push("/dashboard")
      }
    }
  }, [state, router, isEditing])

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()])
      setNewTag("")
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove))
  }

  const handleSubmit = (formData: FormData) => {
    formData.set("title", title)
    formData.set("content", content)
    formData.set("folderId", selectedFolder)
    formData.set("tags", tags.join(","))
    formData.set("isFavorite", isFavorite.toString())
    action(formData)
  }

  const handleQuickSummary = async () => {
    if (!content.trim()) {
      alert("Please add some content to generate a summary")
      return
    }

    if (!isEditing || !note?.id) {
      alert("Please save the note first before generating a summary")
      return
    }

    setAiLoading(true)
    const result = await generateSummary(note.id, "auto")
    setAiLoading(false)

    if (result.success) {
      router.refresh()
    } else {
      alert(result.error || "Failed to generate summary")
    }
  }

  const isLoading = state?.loading || false
  const canSave = title.trim() && content.trim()

  return (
    <form action={handleSubmit} className="max-w-4xl mx-auto space-y-6">
      {state?.error && (
        <div className="bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 rounded-md">
          {state.error}
        </div>
      )}

      {state?.success && isEditing && (
        <div className="bg-primary/10 border border-primary/50 text-primary px-4 py-3 rounded-md">
          Note updated successfully!
        </div>
      )}

      {/* Note Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="font-sans">{isEditing ? "Edit Note" : "Note Details"}</CardTitle>
            <div className="flex items-center space-x-2">
              <Button
                type="button"
                variant={isFavorite ? "default" : "outline"}
                size="sm"
                onClick={() => setIsFavorite(!isFavorite)}
              >
                <Star className={`h-4 w-4 mr-2 ${isFavorite ? "fill-current" : ""}`} />
                {isFavorite ? "Favorited" : "Add to Favorites"}
              </Button>
              <Button type="submit" disabled={isLoading || !canSave}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {isEditing ? "Updating..." : "Saving..."}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {isEditing ? "Update Note" : "Save Note"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium mb-2">
              Title
            </label>
            <Input
              id="title"
              name="title"
              placeholder="Enter note title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-lg"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="folder" className="block text-sm font-medium mb-2">
                <Folder className="h-4 w-4 inline mr-1" />
                Folder
              </label>
              <Select value={selectedFolder} onValueChange={setSelectedFolder}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a folder" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">No folder</SelectItem>
                  {folders.map((folder) => (
                    <SelectItem key={folder.id} value={folder.id}>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: folder.color }} />
                        <span>{folder.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label htmlFor="tags" className="block text-sm font-medium mb-2">
                <Tag className="h-4 w-4 inline mr-1" />
                Tags
              </label>
              <div className="flex space-x-2">
                <Input
                  id="tags"
                  placeholder="Add a tag..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                />
                <Button type="button" variant="outline" onClick={handleAddTag}>
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Note Content */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="font-sans">Content</CardTitle>
            <div className="flex items-center space-x-2">
              <Button type="button" variant="outline" size="sm">
                <Upload className="h-4 w-4 mr-2" />
                Upload File
              </Button>
              {isEditing && (
                <Button type="button" variant="outline" size="sm" onClick={handleQuickSummary} disabled={aiLoading}>
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Summarizing...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4 mr-2" />
                      Quick Summary
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Textarea
            name="content"
            placeholder="Start writing your note here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[400px] resize-none font-serif text-base leading-relaxed"
            required
          />
          <div className="mt-2 text-sm text-muted-foreground">{content.length} characters</div>
        </CardContent>
      </Card>

      {/* AI Features */}
      <Card>
        <CardHeader>
          <CardTitle className="font-sans flex items-center">
            <Brain className="h-5 w-5 mr-2 text-primary" />
            AI Features
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              type="button"
              variant="outline"
              className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent"
            >
              <Brain className="h-6 w-6 text-primary" />
              <div className="text-center">
                <div className="font-medium">Auto Summary</div>
                <div className="text-xs text-muted-foreground">Generate key points</div>
              </div>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent"
            >
              <Tag className="h-6 w-6 text-primary" />
              <div className="text-center">
                <div className="font-medium">Smart Tags</div>
                <div className="text-xs text-muted-foreground">AI-suggested tags</div>
              </div>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent"
            >
              <Folder className="h-6 w-6 text-primary" />
              <div className="text-center">
                <div className="font-medium">Auto Organize</div>
                <div className="text-xs text-muted-foreground">Suggest folder</div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
