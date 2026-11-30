import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { phoneArt, phoneImage } from './phoneArt'

type Gesture = { x: number; y: number; id: number; dragging: boolean }

export function PhoneShowcase({ active, select, inspect }: {
  active: number
  select: (index: number) => void
  inspect: () => void
}) {
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const reduceMotion = useReducedMotion()
  const turn = (direction: number) => select((active + direction + phoneArt.length) % phoneArt.length)

  function resetTilt(shelf: HTMLDivElement) {
    shelf.style.removeProperty('--lean-x')
    shelf.style.removeProperty('--lean-y')
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    suppressClick.current = false
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, dragging: false }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const shelf = event.currentTarget
    const start = gesture.current
    if (!start) {
      if (reduceMotion || event.pointerType !== 'mouse') return
      const { left, top, width, height } = shelf.getBoundingClientRect()
      shelf.style.setProperty('--lean-x', String((event.clientX - left) / width * 2 - 1))
      shelf.style.setProperty('--lean-y', String((event.clientY - top) / height * 2 - 1))
      return
    }
    if (start.id !== event.pointerId) return
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (!start.dragging && Math.abs(x) > 10 && Math.abs(x) > Math.abs(y)) {
      start.dragging = true
      shelf.setPointerCapture(event.pointerId)
      resetTilt(shelf)
    }
    if (!reduceMotion && start.dragging) {
      shelf.dataset.dragging = ''
      shelf.style.setProperty('--drag-x', `${Math.min(105, Math.max(-105, x * .65))}px`)
    }
  }

  function finishGesture(shelf: HTMLDivElement) {
    gesture.current = null
    delete shelf.dataset.dragging
    shelf.style.removeProperty('--drag-x')
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    finishGesture(event.currentTarget)
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (Math.abs(x) > 35 && Math.abs(x) > Math.abs(y)) {
      suppressClick.current = true
      turn(x > 0 ? -1 : 1)
    }
  }

  function browseWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' ? -1 : 1
    if (event.target instanceof HTMLElement && event.target.matches('.shelf-phone')) {
      event.currentTarget.querySelector<HTMLElement>(`[data-position="${direction}"]`)?.focus({ preventScroll: true })
    }
    turn(direction)
  }

  return <div className="phone-showcase" role="group" aria-label="Phone showcase" onKeyDown={browseWithKeys}>
    <div className="phone-shelf" onPointerDown={begin} onPointerMove={move} onPointerUp={release}
      onPointerCancel={event => { if (gesture.current?.id === event.pointerId) finishGesture(event.currentTarget) }}
      onLostPointerCapture={event => {
        if (event.target === event.currentTarget && gesture.current?.id === event.pointerId) finishGesture(event.currentTarget)
      }}
      onPointerLeave={event => {
        if (!gesture.current?.dragging) finishGesture(event.currentTarget)
        resetTilt(event.currentTarget)
      }}
      onClickCapture={event => {
        if (!suppressClick.current || event.detail === 0) return
        suppressClick.current = false
        event.stopPropagation()
      }}>
      {phoneArt.map((phone, index) => {
        const distance = (index - active + phoneArt.length) % phoneArt.length
        const offset = distance > phoneArt.length / 2 ? distance - phoneArt.length : distance
        return <button className="shelf-phone" type="button" data-position={offset} key={phone.slug}
          tabIndex={offset === 0 ? 0 : -1} aria-hidden={Math.abs(offset) > 2 || undefined}
          aria-label={offset === 0 ? `View ${phone.label} angles` : `Select ${phone.label}`}
          onClick={offset === 0 ? inspect : () => select(index)}>
          {Math.abs(offset) <= 3 && <img src={phoneImage(phone)} alt="" decoding="async" draggable={false}
            fetchPriority={offset === 0 ? 'high' : 'auto'} loading={Math.abs(offset) > 2 ? 'lazy' : 'eager'} />}
        </button>
      })}
    </div>
    <div className="shelf-controls">
      <button className="icon-button" type="button" onClick={() => turn(-1)} aria-label="Previous showcase image"><ArrowLeft size={18} /></button>
      <button className="icon-button" type="button" onClick={() => turn(1)} aria-label="Next showcase image"><ArrowRight size={18} /></button>
    </div>
    <span className="visually-hidden" aria-live="polite">{phoneArt[active].label}, {active + 1} of {phoneArt.length}</span>
  </div>
}
