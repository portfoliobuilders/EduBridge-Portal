import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'

// Fail closed: without Supabase config we cannot check a session or a rate
// limit, so refuse the request instead of letting it through unchecked.
function misconfiguredResponse(pathname: string) {
  console.error(
    'Proxy refused request: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set'
  )
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })
  }
  return new NextResponse('Service temporarily unavailable.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

// Next.js 16 uses proxy.ts with an exported `proxy` function.
// (middleware.ts / export function middleware is deprecated in Next 16.)
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check rate limit on public endpoints (/r/, /u/, /api/public) via Postgres hit_rate_limit
  if (pathname.startsWith('/r/') || pathname.startsWith('/u/') || pathname.startsWith('/api/public')) {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

    if (!supabaseUrl || !supabaseKey) {
      return misconfiguredResponse(pathname)
    }

    try {
      const supabase = createServerClient<Database>(supabaseUrl, supabaseKey, {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: () => {},
        },
      })
      const { data: isLimited } = await supabase.rpc('hit_rate_limit', {
        p_key: ip,
        p_limit: 60,
        p_window_seconds: 60,
      })

      if (isLimited) {
        return NextResponse.json(
          { error: 'Rate limit exceeded: maximum 60 requests per minute.' },
          {
            status: 429,
            headers: {
              'Retry-After': '60',
              'Content-Type': 'application/json',
            },
          }
        )
      }
    } catch (err) {
      console.error('Rate limit check error:', err)
    }

    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    })
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  // Allow public assets and routes that must be accessible without a session
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/brand') ||
    pathname.startsWith('/avatars') ||
    pathname.startsWith('/vendor') ||
    pathname.startsWith('/icons') ||
    pathname.startsWith('/fonts') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/favicon.ico') ||
    pathname === '/icon.png' ||
    pathname === '/icon-preview.html' ||
    pathname === '/apple-touch-icon.png' ||
    pathname.startsWith('/apple-touch-icon') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/manifest.json' ||
    pathname.startsWith('/manifest') ||
    pathname.startsWith('/auth/callback') ||
    pathname.startsWith('/auth/confirm') ||
    pathname.startsWith('/api/cron/') ||
    pathname === '/reset-password'
  ) {
    return response
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    return misconfiguredResponse(pathname)
  }

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: claimsData } = await supabase.auth.getClaims()
  const hasSession = Boolean(claimsData?.claims?.sub)

  const isLoginPage = pathname === '/login'

  if (!hasSession) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (!isLoginPage) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('redirectedFrom', pathname)
      return NextResponse.redirect(redirectUrl)
    }
    return response
  }

  // For API routes, verify active profile in proxy (page routes verify via requireUser() in AppLayout)
  if (pathname.startsWith('/api/')) {
    const userId = claimsData!.claims.sub
    const { data } = await supabase
      .from('profiles')
      .select('is_active')
      .eq('id', userId)
      .single()

    if (data && !data.is_active) {
      await supabase.auth.signOut()
      return NextResponse.json({ error: 'Account inactive' }, { status: 403 })
    }
  }

  // If logged in and browsing /login, redirect to Home — unless they were just
  // bounced here for being inactive, in which case sign out and render /login.
  if (isLoginPage) {
    if (request.nextUrl.searchParams.get('reason') === 'inactive') {
      await supabase.auth.signOut()
      return response
    }
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/'
    redirectUrl.searchParams.delete('redirectedFrom')
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - icon.png, apple-touch-icon.png
     * - public assets
     */
    '/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|apple-touch-icon\\.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ttf|woff|woff2|ico)$).*)',
  ],
}
