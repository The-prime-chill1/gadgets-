export const resetPasswordPath = '/reset-password'

export function readPasswordLink(params: URLSearchParams): { token: string; type: 'recovery' | 'invite' } | null {
  const token = params.get('token_hash')
  const type = params.get('type')
  if (token && (type === 'recovery' || type === 'invite')) return { token, type }
  return null
}

export function normalizePasswordCallback() {
  const url = new URL(window.location.href)
  const landing = url.pathname.replace(/\/+$/, '')
  if (!['', '/login', '/auth/callback', '/auth/confirm', resetPasswordPath].includes(landing)) return

  const fragment = new URLSearchParams(url.hash.slice(1))
  const passwordLink = readPasswordLink(fragment) ?? readPasswordLink(url.searchParams)
  const hasError = [url.searchParams, fragment].some(params => params.has('error_code'))
  if (!passwordLink && !url.searchParams.get('code') && !hasError && fragment.get('type') !== 'recovery') return

  if (passwordLink) {
    // Keep the token out of later requests and leave verification until form submission.
    url.searchParams.delete('token_hash')
    url.searchParams.delete('type')
    url.searchParams.delete('code')
    url.searchParams.delete('sb_flow_id')
    url.hash = new URLSearchParams({ token_hash: passwordLink.token, type: passwordLink.type }).toString()
  }
  url.pathname = resetPasswordPath
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
}
