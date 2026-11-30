import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import { StoreProvider } from '@/hooks/useStore'
import App from './App'
import './styles/base.css'
import './styles/store.css'
import './styles/pages.css'

const client=new QueryClient({defaultOptions:{queries:{staleTime:30_000,retry:1,refetchOnWindowFocus:false}}})
createRoot(document.getElementById('root')!).render(
  <React.StrictMode><QueryClientProvider client={client}><BrowserRouter><AuthProvider><StoreProvider><App /></StoreProvider></AuthProvider></BrowserRouter></QueryClientProvider></React.StrictMode>,
)
