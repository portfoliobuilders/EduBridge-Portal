const DEV_FALLBACK = 'http://localhost:3000'

/**
 * Public base URL of this app, used for links that leave the browser:
 * receipt/statement QR codes, upload links, invite and password-reset emails.
 *
 * Reads NEXT_PUBLIC_APP_URL (inlined at build time, so changing it on Vercel
 * needs a redeploy). Outside production it falls back to localhost; in
 * production a missing or invalid value throws, so a misconfigured deploy
 * fails loudly instead of printing QR codes that point at localhost or the
 * marketing site.
 */
export function getAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim()

  if (!raw) {
    if (process.env.NODE_ENV !== 'production') return DEV_FALLBACK
    throw new Error('NEXT_PUBLIC_APP_URL is not set. Set it in the deployment environment and redeploy.')
  }

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error(`NEXT_PUBLIC_APP_URL is not a valid URL: "${raw}"`)
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`NEXT_PUBLIC_APP_URL must be an http(s) URL: "${raw}"`)
  }

  return raw.replace(/\/+$/, '')
}
