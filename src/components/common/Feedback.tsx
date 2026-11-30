import { Component, type ErrorInfo, type ReactNode, useEffect, useId, useRef } from 'react'
import { AlertCircle, PackageOpen, X } from 'lucide-react'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <div className="loading" role="status"><span />{label}</div>
}

export function ErrorMessage({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="error-box" role="alert"><AlertCircle size={18} /> <span>{error instanceof Error ? error.message : 'Something went wrong. Please try again.'}</span>{retry && <button type="button" onClick={retry}>Retry</button>}</div>
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return <div className="empty"><PackageOpen size={31} strokeWidth={1.4} /><h3>{title}</h3>{text && <p>{text}</p>}{children}</div>
}

export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(_error: Error, _info: ErrorInfo) {}
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function Dialog({ title, close, children, className = '' }: { title: string; close: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby={heading} className={`dialog ${className}`} onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="dialog-inner"><div className="dialog-head"><h2 id={heading}>{title}</h2><button className="icon-button" type="button" aria-label="Close" onClick={close}><X /></button></div>{children}</div>
  </dialog>
}

export function Skeletons({ count = 4 }: { count?: number }) {
  return <div className="product-grid" role="status" aria-label="Loading products">{Array.from({ length: count }, (_, i) => <div className="skeleton" key={i} />)}</div>
}
