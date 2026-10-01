"use server"

import { createClient } from "@/lib/supabase/server"

export async function createCheckoutSession(priceId: string, planType: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to subscribe" }
  }

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/create-checkout-session`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ priceId, planType }),
      },
    )

    const result = await response.json()

    if (!response.ok) {
      return { error: result.error || "Failed to create checkout session" }
    }

    return { success: true, url: result.url }
  } catch (error) {
    console.error("Create checkout session error:", error)
    return { error: "Failed to create checkout session" }
  }
}

export async function createPortalSession() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to access billing portal" }
  }

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/create-portal-session`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      },
    )

    const result = await response.json()

    if (!response.ok) {
      return { error: result.error || "Failed to create portal session" }
    }

    return { success: true, url: result.url }
  } catch (error) {
    console.error("Create portal session error:", error)
    return { error: "Failed to create portal session" }
  }
}

export async function getSubscriptionLimits(tier: string) {
  const limits = {
    free: {
      notes_per_month: 50,
      summaries_per_month: 20,
      storage_mb: 100,
      file_upload: false,
    },
    pro: {
      notes_per_month: 500,
      summaries_per_month: 200,
      storage_mb: 1000,
      file_upload: true,
    },
    premium: {
      notes_per_month: -1, // unlimited
      summaries_per_month: -1, // unlimited
      storage_mb: 10000,
      file_upload: true,
    },
  }

  return limits[tier as keyof typeof limits] || limits.free
}

export async function getCurrentUsage(userId: string) {
  const supabase = await createClient()
  const currentMonth = new Date().toISOString().slice(0, 7)

  const { data: usage } = await supabase
    .from("usage_tracking")
    .select("*")
    .eq("user_id", userId)
    .eq("month_year", currentMonth)
    .single()

  return (
    usage || {
      notes_created: 0,
      summaries_generated: 0,
      files_uploaded: 0,
      storage_used_mb: 0,
    }
  )
}
