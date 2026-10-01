"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, Star, MoreHorizontal, Brain, Calendar, Folder } from "lucide-react"
import Link from "next/link"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { toggleNoteFavorite, deleteNote } from "@/lib/note-actions"
import { useRouter } from "next/navigation"

interface Note {
  id: string
  title: string
  content: string
  is_favorite: boolean
  tags: string[]
  created_at: string
  updated_at: string
  note_type: string
}

interface NotesGridProps {
  notes: Note[]
}

export default function NotesGrid({ notes }: NotesGridProps) {
  const router = useRouter()

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const truncateContent = (content: string, maxLength = 150) => {
    if (content.length <= maxLength) return content
    return content.substring(0, maxLength) + "..."
  }

  const handleToggleFavorite = async (noteId: string, currentFavorite: boolean) => {
    await toggleNoteFavorite(noteId, !currentFavorite)
    router.refresh()
  }

  const handleDeleteNote = async (noteId: string) => {
    if (confirm("Are you sure you want to delete this note? This action cannot be undone.")) {
      await deleteNote(noteId)
      router.refresh()
    }
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="bg-muted rounded-full p-6 mb-4">
          <FileText className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold font-sans mb-2">No notes yet</h3>
        <p className="text-muted-foreground mb-6 max-w-md font-serif">
          Create your first note and start organizing your thoughts with AI-powered summaries.
        </p>
        <Link href="/dashboard/new">
          <Button>
            <FileText className="h-4 w-4 mr-2" />
            Create Your First Note
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold font-sans">Your Notes</h1>
        <p className="text-muted-foreground">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {notes.map((note) => (
          <Card key={note.id} className="hover:shadow-md transition-shadow group">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg font-sans line-clamp-2 mb-2">
                    <Link href={`/dashboard/note/${note.id}`} className="hover:text-primary transition-colors">
                      {note.title}
                    </Link>
                  </CardTitle>
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(note.updated_at)}</span>
                    {note.note_type === "file" && (
                      <>
                        <span>•</span>
                        <Badge variant="secondary" className="text-xs">
                          File
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  {note.is_favorite && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleToggleFavorite(note.id, note.is_favorite)}>
                        <Star className="h-4 w-4 mr-2" />
                        {note.is_favorite ? "Remove from favorites" : "Add to favorites"}
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Brain className="h-4 w-4 mr-2" />
                        Generate Summary
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Folder className="h-4 w-4 mr-2" />
                        Move to Folder
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteNote(note.id)}>
                        Delete Note
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4 font-serif line-clamp-4">
                {truncateContent(note.content)}
              </p>
              {note.tags && note.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {note.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {note.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{note.tags.length - 3} more
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
