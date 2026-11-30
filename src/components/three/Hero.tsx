import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { ErrorBoundary } from '@/components/common/Feedback'
import type { Settings } from '@/types/store'

const Scene = lazy(() => import('./ConceptScene'))
const finishes = [{name:'Space Blue', color:'#607bb9', poster:'hero'}, {name:'Midnight',color:'#353947',poster:'hero-midnight'}, {name:'Silver',color:'#b9c2d3',poster:'hero-silver'}, {name:'Titanium',color:'#9f8d81',poster:'hero-titanium'}]
const defaultTitle = 'THE FUTURE IN YOUR HANDS.'
const initialDescription = 'Experience the next level of technology. Discover premium smartphones, laptops and accessories at CHILL GADGETS.'

export default function Hero({ settings }: { settings?: Settings }) {
  const [finish, setFinish] = useState(finishes[0])
  const [enhance, setEnhance] = useState(false)
  const [ready, setReady] = useState(false)
  const section = useRef<HTMLElement>(null)
  const progress = useRef(0)
  const draw = useRef<() => void>(() => {})
  const reduced = useReducedMotion()
  useEffect(() => {
    let disposed = false
    let cleanup: undefined | (() => void)
    if (reduced || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    setEnhance(true)
    if (!reduced) void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}]) => {
      if (disposed || !section.current) return
      gsap.registerPlugin(ScrollTrigger)
      const media = gsap.matchMedia()
      media.add({ desktop: '(min-width: 900px)', mobile: '(max-width: 899px)', pin: '(min-width: 900px) and (max-height: 780px)' }, ({ conditions }) => {
        const anim = gsap.to(progress, { current: 1, ease: 'none', onUpdate:()=>draw.current(), scrollTrigger: {
          trigger: section.current, start: conditions?.mobile ? 'top 60px' : 'top 69px',
          end: conditions?.pin ? '+=420' : conditions?.desktop ? '+=310' : 'bottom 20%',
          pin: Boolean(conditions?.pin), scrub: .32, invalidateOnRefresh: true,
        } })
        return () => { anim.kill(); progress.current = 0 }
      })
      cleanup = () => media.revert()
    }).catch(() => {})
    return () => { disposed = true; cleanup?.() }
  },[reduced])
  const title = settings?.hero_title || defaultTitle
  const poster = <img className="hero-poster" src={'/images/'+(ready?'hero':finish.poster)+'.webp'} alt="" fetchPriority="high" />
  return <section className="hero" ref={section} aria-labelledby="hero-title">
    <div className="hero-gridlines" />
    <div className="shell hero-layout">
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow"><span /> PREMIUM GADGETS. TRUSTED DEALS.</div>
        <h1 id="hero-title">{title === defaultTitle ? <>THE FUTURE<br />{' '}IN YOUR <em>HANDS.</em></> : title}</h1>
        <p>{settings?.hero_description || initialDescription}</p>
        <div className="hero-actions"><Link className="button primary" to="/shop/phones">SHOP PHONES <ArrowUpRight size={17} /></Link><Link className="button hero-ghost" to="/shop">EXPLORE STORE <ArrowRight size={16} /></Link></div>
        <a className="scroll-cue" href="#categories"><span><ArrowDown size={14} /></span> SCROLL TO EXPLORE</a>
      </div>
      <div className="hero-display">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
        <div className="hero-visual" role="img" aria-label={`3D iPhone 18-inspired concept in ${finish.name}`}>
          {poster}
          {enhance && <div className={`hero-canvas ${ready ? 'is-ready' : ''}`}><ErrorBoundary fallback={poster}><Suspense fallback={null}><Scene finish={finish.color} progress={progress} requestDraw={draw} onReady={() => setReady(true)} /></Suspense></ErrorBoundary></div>}
        </div>
        <div className="concept-label"><span /> <div><strong>iPhone 18 concept</strong><small>3D DESIGN STUDY</small></div></div>
        <div className="finish-panel">
          <div><div className="eyebrow">CHOOSE YOUR FINISH</div><span className="finish-name" aria-live="polite">{finish.name}</span></div>
          <div className="swatches" aria-label="Phone finishes">{finishes.map(item => <button type="button" key={item.name} title={item.name} aria-label={item.name} aria-pressed={finish.name === item.name} style={{'--swatch':item.color} as React.CSSProperties} onClick={() => setFinish(item)} />)}</div>
          <Link className="finish-link" aria-label="Explore this phone" to={settings?.hero_product_slug ? '/product/' + settings.hero_product_slug : '/product/iphone-18-concept'}><span>Explore this phone</span><ArrowUpRight size={17} /></Link>
        </div>
      </div>
    </div>
  </section>
}
