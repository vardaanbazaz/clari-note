import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import DashboardLayout from "@/components/dashboard-layout"
import NoteEditor from "@/components/note-editor"

export default async function NewNotePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Fetch user's folders for the editor
  const { data: folders } = await supabase
    .from("folders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  // Fetch user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  return (
    <DashboardLayout user={user} profile={profile} folders={folders || []}>
      <div className="flex-1 flex flex-col">
        <header className="border-b bg-background p-6">
          <h1 className="text-2xl font-bold font-sans">Create New Note</h1>
          <p className="text-muted-foreground font-serif">
            Start writing and let AI help you organize and summarize your thoughts.
          </p>
        </header>
        <main className="flex-1 p-6">
          <NoteEditor folders={folders || []} />
        </main>
      </div>
    </DashboardLayout>
  )
}
