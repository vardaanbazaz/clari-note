import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import DashboardLayout from "@/components/dashboard-layout"
import BillingContent from "@/components/billing-content"
import { getCurrentUsage, getSubscriptionLimits } from "@/lib/subscription-actions"

export default async function BillingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Fetch user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  // Fetch user's folders
  const { data: folders } = await supabase
    .from("folders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  // Get current usage and limits
  const usage = await getCurrentUsage(user.id)
  const limits = await getSubscriptionLimits(profile?.subscription_tier || "free")

  return (
    <DashboardLayout user={user} profile={profile} folders={folders || []}>
      <div className="flex-1 flex flex-col">
        <header className="border-b bg-background p-6">
          <h1 className="text-2xl font-bold font-sans">Billing & Subscription</h1>
          <p className="text-muted-foreground font-serif">Manage your subscription and view your usage statistics.</p>
        </header>
        <main className="flex-1 p-6">
          <BillingContent profile={profile} usage={usage} limits={limits} />
        </main>
      </div>
    </DashboardLayout>
  )
}
