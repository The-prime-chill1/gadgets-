import { lazy, Suspense, useState } from 'react'
import { Box, ImageIcon } from 'lucide-react'
import { ErrorBoundary, Spinner } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'
import type { ProductImage } from '@/types/store'
import type { Angle } from '@/components/three/ModelCanvas'

const ModelCanvas = lazy(() => import('@/components/three/ModelCanvas'))

export default function ProductViewer({ model, image, name, images, finish }: { model?: string; image?: string; name: string; images: ProductImage[]; finish?: string }) {
  const [selected, setSelected] = useState<string>()
  const [mode, setMode] = useState('images')
  const [view, setView] = useState<{ angle: Angle; revision: number }>({ angle: 'front', revision: 0 })
  const gallery = [...(image ? [{id:'cover',url:image,alt:name,label:'Product',position:-1}] : []), ...images.filter(i => i.url !== image).sort((a,b) => a.position-b.position)]
  const current = gallery.find(i => i.url === selected) ?? gallery[0]
  const showModel = mode === 'model' && model
  const fallback = <><Image src={current?.url} alt={current?.alt || name} />{showModel && <p className="viewer-message">3D preview unavailable. Product image shown.</p>}</>
  return <div className="viewer">
    <div className="detail-visual">
      {showModel ? <ErrorBoundary key={model} fallback={fallback}><Suspense fallback={<Spinner label="Loading 3D model" />}><ModelCanvas src={model} {...view} finish={finish} /></Suspense></ErrorBoundary> : fallback}
    </div>
    {model && <div className="viewer-modes"><button className="button subtle" aria-pressed={!showModel} onClick={() => setMode('images')}><ImageIcon size={16} /> Images</button><button className="button subtle" aria-pressed={Boolean(showModel)} onClick={() => setMode('model')}><Box size={16} /> 3D viewer</button></div>}
    {showModel ? <div className="options viewer-modes">{(['front','side','back','360°'] as Angle[]).map(angle => <button key={angle} aria-pressed={view.angle === angle} onClick={() => setView({angle,revision:view.revision+1})}>{angle.toUpperCase()}</button>)}<p>Drag to rotate. Scroll or pinch to zoom.</p></div>
    : gallery.length > 1 && <div className="thumbnails">{gallery.map(i => <button key={i.id} aria-label={i.label || i.alt || 'Show product angle'} aria-pressed={i.url === current?.url} onClick={() => setSelected(i.url)}><Image src={i.url} alt={i.alt || name} />{i.label && <small>{i.label}</small>}</button>)}</div>}
  </div>
}
