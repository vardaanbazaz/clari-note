import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import DashboardLayout from "@/components/dashboard-layout"
import NoteEditor from "@/components/note-editor"
import AISummaryPanel from "@/components/ai-summary-panel"

interface NotePageProps {
  params: Promise<{
    id: string
  }>
}

export default async function NotePage({ params }: NotePageProps) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Fetch the specific note
  const { data: note, error } = await supabase
    .from("notes")
    .select(`
      *,
      note_folders (
        folder_id,
        folders (
          id,
          name,
          color
        )
      )
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (error || !note) {
    notFound()
  }

  // Fetch user's folders for the editor
  const { data: folders } = await supabase
    .from("folders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  // Fetch user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  // Add folder_id to note if it exists
  const noteWithFolder = {
    ...note,
    folder_id: note.note_folders?.[0]?.folder_id || null,
  }

  return (
    <DashboardLayout user={user} profile={profile} folders={folders || []}>
      <div className="flex-1 flex flex-col">
        <header className="border-b bg-background p-6">
          <h1 className="text-2xl font-bold font-sans">Edit Note</h1>
          <p className="text-muted-foreground font-serif">Make changes to your note and let AI help you improve it.</p>
        </header>
        <main className="flex-1 p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <NoteEditor folders={folders || []} note={noteWithFolder} isEditing={true} />
            </div>
            <div className="lg:col-span-1">
              <AISummaryPanel noteId={id} noteContent={note.content} />
            </div>
          </div>
        </main>
      </div>
    </DashboardLayout>
  )
}
