export const resetPasswordPath = '/reset-password'

export function readPasswordLink(params: URLSearchParams, defaultType?: 'recovery'): { token: string; type: 'recovery' | 'invite' } | null {
  const token = params.get('token_hash')
  const type = params.get('type') ?? defaultType
  if (token && (type === 'recovery' || type === 'invite')) return { token, type }
  return null
}

export function normalizePasswordCallback() {
  const url = new URL(window.location.href)
  const landing = url.pathname.replace(/\/+$/, '')
  if (!['', '/login', '/auth/callback', '/auth/confirm', resetPasswordPath].includes(landing)) return

  const fragment = new URLSearchParams(url.hash.slice(1))
  const defaultType = landing === resetPasswordPath ? 'recovery' : undefined
  const passwordLink = readPasswordLink(fragment, defaultType) ?? readPasswordLink(url.searchParams, defaultType)
  const code = url.searchParams.get('code')
  const flowId = url.searchParams.get('sb_flow_id')
  const hasError = [url.searchParams, fragment].some(params => params.has('error') || params.has('error_code'))
  const implicit = fragment.has('access_token') || fragment.has('refresh_token')
  if (!passwordLink && !code && !hasError && !implicit) return

  for (const key of ['token_hash', 'type', 'code', 'sb_flow_id']) url.searchParams.delete(key)
  if (passwordLink) {
    url.hash = new URLSearchParams({ token_hash: passwordLink.token, type: passwordLink.type }).toString()
    for (const key of ['error', 'error_code', 'error_description']) url.searchParams.delete(key)
  } else if (implicit) {
    url.hash = ''
    url.searchParams.set('error_code', 'unsupported_reset_link')
  }
  url.pathname = resetPasswordPath
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  if (code && !passwordLink && !hasError && !implicit) return { code, flowId }
}
