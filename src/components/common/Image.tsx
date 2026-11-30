import { useState, type ImgHTMLAttributes } from 'react'
import { ImageIcon } from 'lucide-react'

export function Image({ src, alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [bad, setBad] = useState<string>()
  if (!src || bad === src) return <div className="image-placeholder" role="img" aria-label={alt || 'Product image unavailable'}><ImageIcon size={30} strokeWidth={1.25} /></div>
  return <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" {...props} onError={() => setBad(src)} />
}
