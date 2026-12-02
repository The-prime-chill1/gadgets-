import { setAdminSessionPreference, supabase } from '@/lib/supabase'
import { getSiteOrigin } from '@/lib/site'
import { resetPasswordPath } from '@/lib/passwordLinks'
import { checked } from './store'

export async function login(email: string, password: string, remember: boolean) {
  const restorePreference = setAdminSessionPreference(remember)
  try {
    checked(await supabase.auth.signInWithPassword({ email, password }))
  } catch (error) {
    restorePreference()
    throw error
  }
}
const siteOrigin = getSiteOrigin(import.meta.env.VITE_SITE_URL)
export const recoveryUrl = new URL('/forgot-password', siteOrigin).href

export async function sendRecovery(email: string) {
  const redirectTo = new URL(resetPasswordPath, siteOrigin).href
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  if (error) throw error
}

export async function verifyPasswordLink(tokenHash: string, type: 'recovery' | 'invite') {
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
  if (error) throw error
  if (!data.session) throw new Error('Could not verify the reset. Use the latest email.')
}

export const changePassword = async (password: string) => checked(await supabase.auth.updateUser({password}))
export function logout() { return supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error) throw error}) }
