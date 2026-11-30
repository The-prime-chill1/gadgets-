import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'
import { ShoppingBag } from 'lucide-react'
import { ErrorBoundary } from '@/components/common/Feedback'

const Scene = lazy(() => import('@/components/three/ConceptScene'))

export default function CheckoutGreeting({ name }: { name?: string }) {
  const [show3D, setShow3D] = useState(false)
  const [ready, setReady] = useState(false)
  const reduced = useReducedMotion()
  const progress = useRef(.24)
  const draw = useRef<() => void>(() => {})
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    if (reduced || !matchMedia('(min-width: 900px)').matches) return
    const timer = window.setTimeout(() => setShow3D(true), 180)
    return () => window.clearTimeout(timer)
  }, [reduced])

  useEffect(() => {
    if (!ready) return
    const entrance = animate(.24, .015, {
      duration: .86,
      ease: [0.22,1,0.36,1],
      onUpdate: value => { progress.current = value; draw.current() },
    })
    return () => entrance.stop()
  }, [ready])

  const artwork = <img src="/images/checkout.webp" alt="" width="460" height="300" />
  return <div className="checkout-greeting">
    <div><div className="eyebrow"><ShoppingBag size={16} /> CHILL GADGETS CHECKOUT</div><h1>{name ? `Welcome, ${name}.` : 'Welcome to checkout.'}</h1><p>Enter your delivery details and review your order.</p></div>
    <div aria-hidden="true" className="checkout-ornament">
      {artwork}
      {show3D && !reduced && <div className={`hero-canvas ${ready ? 'is-ready' : ''}`}>
        <ErrorBoundary fallback={artwork}><Suspense fallback={null}>
          <Scene finish="#607bb9" progress={progress} single requestDraw={draw} onReady={onReady} />
        </Suspense></ErrorBoundary>
      </div>}
    </div>
  </div>
}
