import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { useStore } from '@/hooks/useStore'

export default function StoreLayout() {
  const { pathname } = useLocation()
  const { notice, clearNotice } = useStore()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(clearNotice,4200)
    return () => clearTimeout(timer)
  },[notice,clearNotice])
  return <><Header /><main id="main-content"><Outlet /></main><Footer />
    {notice && <div className="toast" role="status"><Check size={17} />{notice}<button className="icon-button" aria-label="Dismiss message" onClick={clearNotice}><X size={16} /></button></div>}
  </>
}
