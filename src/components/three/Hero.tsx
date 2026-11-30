import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Dialog } from '@/components/common/Feedback'
import { conceptFinishes } from './showcaseFinishes'
import { PhoneShowcase } from './PhoneShowcase'
import { phoneArt, phoneImage } from './phoneArt'
import type { Settings } from '@/types/store'

const defaultTitle = 'THE FUTURE IN YOUR HANDS.'
const defaultDescription = 'New and UK-used gadgets you can trust.'
const originalDescription = 'Experience the next level of technology. Discover premium smartphones, laptops and accessories at CHILL GADGETS.'
const storyFinishes = conceptFinishes.map(finish => phoneArt.findIndex(phone => phone.finish === finish.slug))
const storyLayout = '(min-width: 760px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)'

export default function Hero({ settings }: { settings?: Settings }) {
  const [active, setActive] = useState(0)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
  const manual = useRef(false)
  const section = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = section.current
    const scene = frame.current
    if (!node || !scene) return

    const layout = window.matchMedia(storyLayout)
    let animationFrame = 0
    let stickyTop = 0
    let travel = 0

    function followScroll() {
      if (!node || !layout.matches || travel <= 0 || !Number.isFinite(stickyTop)) return
      const progress = Math.min(1, Math.max(0, (stickyTop - node.getBoundingClientRect().top) / travel))
      const movement = Math.sin(progress * Math.PI)
      node.style.setProperty('--story-spread', `${movement * 24}px`)
      node.style.setProperty('--story-lift', `${movement * -13}px`)
      if (!manual.current) setActive(storyFinishes[Math.round(progress * (storyFinishes.length - 1))])
    }

    function scheduleScroll() {
      if (animationFrame || !layout.matches) return
      animationFrame = requestAnimationFrame(() => {
        animationFrame = 0
        followScroll()
      })
    }

    function measure() {
      if (!node || !scene) return
      stickyTop = Number.parseFloat(getComputedStyle(scene).top)
      travel = node.offsetHeight - scene.offsetHeight
      if (layout.matches) followScroll()
      else {
        node.style.removeProperty('--story-spread')
        node.style.removeProperty('--story-lift')
        if (!manual.current) setActive(storyFinishes[0])
      }
    }

    const observer = new ResizeObserver(measure)
    observer.observe(scene)
    measure()
    layout.addEventListener('change', measure)
    window.addEventListener('scroll', scheduleScroll, { passive: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(animationFrame)
      layout.removeEventListener('change', measure)
      window.removeEventListener('scroll', scheduleScroll)
    }
  }, [])

  const title = settings?.hero_title || defaultTitle
  const activeIndex = phoneArt[active] ? active : 0
  const art = phoneArt[activeIndex]
  const galleryArt = galleryIndex === null ? null : phoneArt[galleryIndex]
  const currentFinish = conceptFinishes.find(finish => finish.slug === art.finish)
  const conceptSlug = settings?.hero_product_slug || 'iphone-18-concept'
  const conceptLink = '/product/' + conceptSlug + (currentFinish && conceptSlug === 'iphone-18-concept' ? '?finish=' + currentFinish.slug : '')
  function select(index: number) {
    manual.current = true
    setActive(index)
  }
  function inspect() {
    manual.current = true
    setGalleryIndex(activeIndex)
  }
  const turnGallery = (step: number) => setGalleryIndex(index => index === null ? null : (index + step + phoneArt.length) % phoneArt.length)

  return <section className="hero" ref={section} aria-labelledby="hero-title">
    <div className="hero-frame" ref={frame} style={{ '--hero-tint': currentFinish?.swatch ?? '#9bb8d7' } as CSSProperties}>
      <PhoneShowcase active={activeIndex} select={select} inspect={inspect} />
      <div className="finish-panel">
        <span className="finish-name">
          {currentFinish ? 'iPhone 18 Pro Max Concept' : art.label}
          {currentFinish && <span className="finish-detail" key={currentFinish.slug}>{currentFinish.name}</span>}
        </span>
        <div className="swatches" role="group" aria-label="Concept finishes">{conceptFinishes.map(item =>
          <button type="button" key={item.slug} title={item.name} aria-label={item.name} aria-pressed={currentFinish?.slug === item.slug}
            style={{ '--swatch': item.swatch } as CSSProperties} onClick={() => select(phoneArt.findIndex(phone => phone.finish === item.slug))} />
        )}</div>
        {currentFinish
          ? <Link className="finish-link" aria-label="Explore this phone" to={conceptLink}>View <ArrowRight size={13} /></Link>
          : <button className="finish-link" type="button" onClick={inspect}>View <ArrowRight size={13} /></button>}
      </div>
      <div className="hero-copy">
        <h1 id="hero-title">{title.trim().toUpperCase() === defaultTitle ? <>The future in your <em>hands.</em></> : title}</h1>
        <p>{settings?.hero_description && settings.hero_description !== originalDescription ? settings.hero_description : defaultDescription}</p>
        <div className="hero-actions">
          <Link className="button primary" to="/shop">Shop now</Link>
          <Link className="button hero-ghost" to="/deals">Today’s deals <ArrowRight size={15} /></Link>
        </div>
      </div>
    </div>
    {galleryArt && <Dialog title="Phone gallery" close={() => setGalleryIndex(null)} className="phone-gallery">
      <img className="gallery-art" src={phoneImage(galleryArt, true)} alt={galleryArt.label + ' · ' + galleryArt.angle} />
      <div className="gallery-controls">
        <button className="icon-button" type="button" aria-label="Previous gallery image" onClick={() => turnGallery(-1)}><ArrowLeft size={19} /></button>
        <div aria-live="polite"><strong>{galleryArt.label}</strong><span>{galleryArt.angle} · {(galleryIndex ?? 0) + 1} / {phoneArt.length}</span></div>
        <button className="icon-button" type="button" aria-label="Next gallery image" onClick={() => turnGallery(1)}><ArrowRight size={19} /></button>
      </div>
    </Dialog>}
  </section>
}
