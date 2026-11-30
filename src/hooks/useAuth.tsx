import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { isAdmin } from '@/services/customer'
import { clearCheckoutSession } from '@/lib/checkoutSession'

const Auth = createContext<{ session: Session | null; loading: boolean; recovery: boolean; user: Session['user'] | null; finishRecovery: () => void }>({
  session: null, loading: true, recovery: false, user: null, finishRecovery: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(() => sessionStorage.getItem('cg-recovery') === 'true')
  function finishRecovery() {
    sessionStorage.removeItem('cg-recovery')
    setRecovery(false)
  }
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setLoading(false)
      if (event === 'PASSWORD_RECOVERY' || (next && location.pathname === '/reset-password' && new URLSearchParams(location.search).has('code'))) {
        sessionStorage.setItem('cg-recovery', 'true')
        setRecovery(true)
      }
      if (event === 'SIGNED_OUT') {
        clearCheckoutSession()
        client.removeQueries({
          predicate: ({ queryKey: [key] }) => typeof key === 'string'
            && (key.startsWith('admin-') || ['orders', 'profile', 'addresses', 'stock-history', 'staff-order-variants'].includes(key)),
        })
        finishRecovery()
      }
    })
    return () => subscription.unsubscribe()
  }, [client])
  return <Auth.Provider value={{ session, loading, recovery, user: session?.user ?? null, finishRecovery }}>{children}</Auth.Provider>
}

export const useAuth = () => useContext(Auth)
export function useAdmin() {
  const { user, loading, recovery } = useAuth()
  const enabled = Boolean(user) && !recovery
  const query = useQuery({ queryKey: ['admin-role', user?.id], queryFn: isAdmin, enabled, staleTime: 0 })
  return { allowed: enabled && Boolean(query.data), loading: loading || enabled && query.isPending, error: query.error, retry: query.refetch }
}
