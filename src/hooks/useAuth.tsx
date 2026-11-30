import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { isAdmin } from '@/services/customer'

const Auth = createContext<{ session: Session | null; loading: boolean; recovery: boolean; user: Session['user'] | null }>({
  session: null, loading: true, recovery: false, user: null,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(() => sessionStorage.getItem('cg-recovery') === 'true')
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setLoading(false)
      if (event === 'PASSWORD_RECOVERY' || (next && location.pathname === '/reset-password' && new URLSearchParams(location.search).has('code'))) {
        sessionStorage.setItem('cg-recovery', 'true')
        setRecovery(true)
      }
      if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('cg-recovery')
        setRecovery(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])
  return <Auth.Provider value={{ session, loading, recovery, user: session?.user ?? null }}>{children}</Auth.Provider>
}

export const useAuth = () => useContext(Auth)
export function useAdmin() {
  const { user, loading } = useAuth()
  const query = useQuery({ queryKey: ['admin-role', user?.id], queryFn: isAdmin, enabled: Boolean(user), staleTime: 0 })
  return { allowed: Boolean(user && query.data), loading: loading || Boolean(user && query.isPending), error: query.error }
}
