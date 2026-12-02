import { createClient, isAuthPKCECodeVerifierMissingError } from '@supabase/supabase-js'
import { normalizePasswordCallback } from './passwordLinks'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.')

const sessionPreference = 'cg-admin-session'

export function setAdminSessionPreference(remember: boolean) {
  const previous = sessionStorage.getItem(sessionPreference)
  sessionStorage.setItem(sessionPreference, remember ? 'persistent' : 'tab')
  return () => {
    if (previous === null) sessionStorage.removeItem(sessionPreference)
    else sessionStorage.setItem(sessionPreference, previous)
  }
}

const authStorage = {
  getItem(name: string) {
    // PKCE recovery links can open in a new tab on the same device.
    if (name.endsWith('-code-verifier')) return localStorage.getItem(name)
    return sessionStorage.getItem(name) ?? localStorage.getItem(name)
  },
  setItem(name: string, value: string) {
    if (name.endsWith('-code-verifier')) {
      localStorage.setItem(name, value)
      return
    }
    const preference = sessionStorage.getItem(sessionPreference)
    const remember = preference === 'persistent' || (preference === null && localStorage.getItem(name) !== null)
    const [storage, alternate] = remember ? [localStorage, sessionStorage] : [sessionStorage, localStorage]
    storage.setItem(name, value)
    alternate.removeItem(name)
  },
  removeItem(name: string) {
    sessionStorage.removeItem(name)
    localStorage.removeItem(name)
  },
}

const passwordCallback = normalizePasswordCallback()

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    storage: authStorage,
    experimental: { appendPkceFlowIdToRedirects: true },
  },
})

export type ResetCallbackResult = 'verified' | 'wrong-browser' | 'failed'

export const resetCallbackResult = passwordCallback ? completeResetCallback(passwordCallback) : undefined

async function completeResetCallback({ code, flowId }: { code: string; flowId: string | null }): Promise<ResetCallbackResult> {
  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined)
    if (isAuthPKCECodeVerifierMissingError(error)) return 'wrong-browser'
    return !error && data.session && 'redirectType' in data && data.redirectType === 'recovery' ? 'verified' : 'failed'
  } catch {
    return 'failed'
  }
}
