"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Check, Crown, Zap, CreditCard } from "lucide-react"
import { createCheckoutSession, createPortalSession } from "@/lib/subscription-actions"

interface BillingContentProps {
  profile: any
  usage: any
  limits: any
}

export default function BillingContent({ profile, usage, limits }: BillingContentProps) {
  const [loading, setLoading] = useState<string | null>(null)

  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "/month",
      description: "Perfect for getting started",
      features: ["50 notes per month", "20 AI summaries per month", "100MB storage", "Basic organization"],
      priceId: null,
      planType: "free",
      current: profile?.subscription_tier === "free",
    },
    {
      name: "Pro",
      price: "$9.99",
      period: "/month",
      description: "For power users and professionals",
      features: [
        "500 notes per month",
        "200 AI summaries per month",
        "1GB storage",
        "File uploads",
        "Priority support",
      ],
      priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
      planType: "pro",
      current: profile?.subscription_tier === "pro",
      popular: true,
    },
    {
      name: "Premium",
      price: "$19.99",
      period: "/month",
      description: "For teams and heavy users",
      features: [
        "Unlimited notes",
        "Unlimited AI summaries",
        "10GB storage",
        "Advanced AI models",
        "Team collaboration",
        "Export features",
      ],
      priceId: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID,
      planType: "premium",
      current: profile?.subscription_tier === "premium",
    },
  ]

  const handleSubscribe = async (priceId: string, planType: string) => {
    setLoading(planType)
    const result = await createCheckoutSession(priceId, planType)

    if (result.success && result.url) {
      window.location.href = result.url
    } else {
      alert(result.error || "Failed to create checkout session")
      setLoading(null)
    }
  }

  const handleManageBilling = async () => {
    setLoading("portal")
    const result = await createPortalSession()

    if (result.success && result.url) {
      window.location.href = result.url
    } else {
      alert(result.error || "Failed to open billing portal")
      setLoading(null)
    }
  }

  const getUsagePercentage = (used: number, limit: number) => {
    if (limit === -1) return 0 // unlimited
    return Math.min((used / limit) * 100, 100)
  }

  const formatUsage = (used: number, limit: number) => {
    if (limit === -1) return `${used} / Unlimited`
    return `${used} / ${limit}`
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Current Plan & Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-sans flex items-center">
              <Crown className="h-5 w-5 mr-2 text-primary" />
              Current Plan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold font-sans capitalize">{profile?.subscription_tier || "Free"}</h3>
                <Badge variant={profile?.subscription_status === "active" ? "default" : "secondary"} className="mt-1">
                  {profile?.subscription_status || "active"}
                </Badge>
              </div>
              {profile?.subscription_tier !== "free" && (
                <Button variant="outline" onClick={handleManageBilling} disabled={loading === "portal"}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  {loading === "portal" ? "Loading..." : "Manage Billing"}
                </Button>
              )}
            </div>
            {profile?.subscription_end_date && (
              <p className="text-sm text-muted-foreground">
                {profile.subscription_status === "canceled"
                  ? `Ends on ${new Date(profile.subscription_end_date).toLocaleDateString()}`
                  : `Next billing: ${new Date(profile.subscription_end_date).toLocaleDateString()}`}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-sans flex items-center">
              <Zap className="h-5 w-5 mr-2 text-primary" />
              Usage This Month
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Notes Created</span>
                <span>{formatUsage(usage.notes_created, limits.notes_per_month)}</span>
              </div>
              <Progress value={getUsagePercentage(usage.notes_created, limits.notes_per_month)} />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>AI Summaries</span>
                <span>{formatUsage(usage.summaries_generated, limits.summaries_per_month)}</span>
              </div>
              <Progress value={getUsagePercentage(usage.summaries_generated, limits.summaries_per_month)} />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Storage Used</span>
                <span>{formatUsage(usage.storage_used_mb, limits.storage_mb)} MB</span>
              </div>
              <Progress value={getUsagePercentage(usage.storage_used_mb, limits.storage_mb)} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subscription Plans */}
      <div>
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold font-sans mb-4">Choose Your Plan</h2>
          <p className="text-muted-foreground font-serif">Upgrade or downgrade your subscription at any time</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Card key={plan.name} className={`relative ${plan.popular ? "border-primary shadow-lg" : ""}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                </div>
              )}
              <CardHeader>
                <CardTitle className="font-sans">{plan.name}</CardTitle>
                <div className="text-3xl font-bold font-sans">
                  {plan.price}
                  <span className="text-sm font-normal">{plan.period}</span>
                </div>
                <p className="text-muted-foreground font-serif">{plan.description}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {plan.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
                {plan.current ? (
                  <Button variant="outline" className="w-full bg-transparent" disabled>
                    Current Plan
                  </Button>
                ) : plan.priceId ? (
                  <Button
                    className="w-full"
                    onClick={() => handleSubscribe(plan.priceId!, plan.planType)}
                    disabled={loading === plan.planType}
                  >
                    {loading === plan.planType ? "Loading..." : `Upgrade to ${plan.name}`}
                  </Button>
                ) : (
                  <Button variant="outline" className="w-full bg-transparent" disabled>
                    Current Plan
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
