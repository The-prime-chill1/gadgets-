import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import { StoreProvider } from '@/hooks/useStore'
import App from './App'
import { StoreSetupError } from './services/store'
import './styles/base.css'
import './styles/store.css'
import './styles/pages.css'
import './styles/showcase.css'

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (attempt, error) => !(error instanceof StoreSetupError) && attempt < 1,
      refetchOnWindowFocus: false,
    },
  },
})
createRoot(document.getElementById('root')!).render(
  <React.StrictMode><QueryClientProvider client={client}><BrowserRouter><AuthProvider><StoreProvider><App /></StoreProvider></AuthProvider></BrowserRouter></QueryClientProvider></React.StrictMode>,
)

if (window.isSecureContext && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(error => {
    console.warn('Chill Gadgets service worker registration failed.', error)
  })
}
