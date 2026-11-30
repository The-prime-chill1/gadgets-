import { supabase } from '@/lib/supabase'
import { checked } from './store'

export const login = async (email: string,password: string) => checked(await supabase.auth.signInWithPassword({email,password}))
export const signup = async (email: string,password: string,name: string,phone: string) => checked(await supabase.auth.signUp({
  email,password,options:{data:{full_name:name,phone},emailRedirectTo:window.location.origin+'/login'},
}))
export const sendRecovery = async (email: string) => checked(await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+'/reset-password'}))
export const changePassword = async (password: string) => checked(await supabase.auth.updateUser({password}))
export function logout() { return supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error) throw error}) }
