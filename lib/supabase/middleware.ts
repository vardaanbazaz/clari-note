import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

// Check if Supabase environment variables are available
export const isSupabaseConfigured =
  typeof process.env.NEXT_PUBLIC_SUPABASE_URL === "string" &&
  process.env.NEXT_PUBLIC_SUPABASE_URL.length > 0 &&
  typeof process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY === "string" &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0

export async function updateSession(request: NextRequest) {
  // If Supabase is not configured, just continue without auth
  if (!isSupabaseConfigured) {
    return NextResponse.next({
      request,
    })
  }

  let response = NextResponse.next({ request })
  let authHeaders: Record<string, string> = {}

  // Create a Supabase client configured to use cookies. setAll writes refreshed
  // auth cookies to both the request (for Server Components downstream) and the response.
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        authHeaders = { ...authHeaders, ...headers }
        Object.entries(authHeaders).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // Redirects must carry any auth cookies set above, or the refreshed session is lost
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    Object.entries(authHeaders).forEach(([key, value]) => redirect.headers.set(key, value))
    return redirect
  }

  // Check if this is an auth callback. /auth/callback exchanges the code itself.
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")

  if (code && request.nextUrl.pathname !== "/auth/callback") {
    // Exchange the code for a session
    await supabase.auth.exchangeCodeForSession(code)
    // Redirect to home page after successful auth
    return redirectTo("/")
  }

  // Refresh session if expired - required for Server Components.
  // getUser() validates the token with Supabase Auth; getSession() does not.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protected routes - redirect to login if not authenticated
  const isAuthRoute =
    request.nextUrl.pathname.startsWith("/auth/login") ||
    request.nextUrl.pathname.startsWith("/auth/sign-up") ||
    request.nextUrl.pathname === "/auth/callback"

  if (!isAuthRoute && !user) {
    return redirectTo("/auth/login")
  }

  return response
}
