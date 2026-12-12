/// <reference types="vite/client" />

const DEFAULT_PROD_API = 'https://bolopaper-api.onrender.com'

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('vercel.app')
    ? DEFAULT_PROD_API
    : '')

/**
 * Resolve an API path so local dev uses Vite's /api proxy while Vercel production
 * calls the persistent Render backend directly (avoiding Vercel's 4.5 MB & 25s proxy limits).
 */
export function apiUrl(path: string): string {
  const resolved = !API_BASE || path.startsWith('http://') || path.startsWith('https://')
    ? path
    : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
  if (typeof window === 'undefined' || !resolved.includes('/api/jobs/')) return resolved
  const [beforeHash, hash = ''] = resolved.split('#', 2)
  const shareToken = new URLSearchParams(window.location.search).get('share_token')
  if (!shareToken) return resolved
  const separator = beforeHash.includes('?') ? '&' : '?'
  return `${beforeHash}${separator}share_token=${encodeURIComponent(shareToken)}${hash ? `#${hash}` : ''}`
}

export function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('boloreader-token') : null
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function formatNetworkError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : fallback
  if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Load failed')) {
    return 'Backend server is waking up (free tier takes ~30–50s) or unreachable. Please wait a moment and try again.'
  }
  return msg
}
