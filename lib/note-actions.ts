"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

export async function createNote(prevState: any, formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to create notes" }
  }

  const title = formData.get("title")?.toString()
  const content = formData.get("content")?.toString()
  const folderId = formData.get("folderId")?.toString()
  const tags = formData.get("tags")?.toString()
  const isFavorite = formData.get("isFavorite") === "true"

  if (!title || !content) {
    return { error: "Title and content are required" }
  }

  try {
    // Create the note
    const { data: note, error: noteError } = await supabase
      .from("notes")
      .insert({
        user_id: user.id,
        title: title.trim(),
        content: content.trim(),
        is_favorite: isFavorite,
        tags: tags
          ? tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : [],
        note_type: "text",
      })
      .select()
      .single()

    if (noteError) {
      return { error: noteError.message }
    }

    // Add to folder if specified
    if (folderId && note) {
      await supabase.from("note_folders").insert({
        note_id: note.id,
        folder_id: folderId,
      })
    }

    // Update usage tracking
    const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM format
    await supabase.from("usage_tracking").upsert(
      {
        user_id: user.id,
        month_year: currentMonth,
        notes_created: 1,
      },
      {
        onConflict: "user_id,month_year",
        ignoreDuplicates: false,
      },
    )

    revalidatePath("/dashboard")
    return { success: true, noteId: note.id }
  } catch (error) {
    console.error("Create note error:", error)
    return { error: "Failed to create note. Please try again." }
  }
}

export async function updateNote(noteId: string, prevState: any, formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to update notes" }
  }

  const title = formData.get("title")?.toString()
  const content = formData.get("content")?.toString()
  const folderId = formData.get("folderId")?.toString()
  const tags = formData.get("tags")?.toString()
  const isFavorite = formData.get("isFavorite") === "true"

  if (!title || !content) {
    return { error: "Title and content are required" }
  }

  try {
    // Update the note
    const { error: noteError } = await supabase
      .from("notes")
      .update({
        title: title.trim(),
        content: content.trim(),
        is_favorite: isFavorite,
        tags: tags
          ? tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : [],
        updated_at: new Date().toISOString(),
      })
      .eq("id", noteId)
      .eq("user_id", user.id)

    if (noteError) {
      return { error: noteError.message }
    }

    // Update folder association
    await supabase.from("note_folders").delete().eq("note_id", noteId)

    if (folderId) {
      await supabase.from("note_folders").insert({
        note_id: noteId,
        folder_id: folderId,
      })
    }

    revalidatePath("/dashboard")
    revalidatePath(`/dashboard/note/${noteId}`)
    return { success: true }
  } catch (error) {
    console.error("Update note error:", error)
    return { error: "Failed to update note. Please try again." }
  }
}

export async function deleteNote(noteId: string) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  try {
    const { error } = await supabase.from("notes").delete().eq("id", noteId).eq("user_id", user.id)

    if (error) {
      throw error
    }

    revalidatePath("/dashboard")
    return { success: true }
  } catch (error) {
    console.error("Delete note error:", error)
    return { error: "Failed to delete note. Please try again." }
  }
}

export async function toggleNoteFavorite(noteId: string, isFavorite: boolean) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in" }
  }

  try {
    const { error } = await supabase
      .from("notes")
      .update({ is_favorite: isFavorite })
      .eq("id", noteId)
      .eq("user_id", user.id)

    if (error) {
      return { error: error.message }
    }

    revalidatePath("/dashboard")
    return { success: true }
  } catch (error) {
    console.error("Toggle favorite error:", error)
    return { error: "Failed to update favorite status" }
  }
}
