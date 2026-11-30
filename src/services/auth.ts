import { setAdminSessionPreference, supabase } from '@/lib/supabase'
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
export const sendRecovery = async (email: string) => checked(await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+'/reset-password'}))
export const changePassword = async (password: string) => checked(await supabase.auth.updateUser({password}))
export function logout() { return supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error) throw error}) }
