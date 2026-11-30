const showroom = '/images/iphone-showcase/'

export const phoneArt = [
  { slug: 'burgundy', label: 'Burgundy', angle: 'Rear and side views', finish: 'burgundy' },
  { slug: 'mist-blue', label: 'Mist Blue', angle: 'Rear and side views' },
  { slug: 'cloud-white', label: 'Cloud White', angle: 'Rear and side views' },
  { slug: 'sage', label: 'Sage', angle: 'Rear and side views' },
  { slug: 'cosmic-orange', label: 'Cosmic Orange', angle: 'Rear and side views' },
  { slug: 'graphite', label: 'Graphite', angle: 'Front and rear views' },
  { slug: 'polished-silver', label: 'Polished Silver', angle: 'Rear and side views' },
  { slug: 'deep-blue', label: 'Deep Blue', angle: 'Front and rear views' },
  { slug: 'dark-titanium', label: 'Dark Titanium', angle: 'Rear and side views' },
  { slug: 'foldable', label: 'Foldable concept', angle: 'Open display and rear view' },
  { slug: 'soft-white', label: 'Soft White', angle: 'Rear and side views' },
  { slug: 'ice-blue', label: 'Ice Blue', angle: 'Rear and side views' },
  { slug: 'frost-blue', label: 'Frost Blue', angle: 'Rear and side views' },
  { slug: 'midnight', label: 'Midnight', angle: 'Rear and side views' },
  { slug: 'natural-titanium', label: 'Natural Titanium', angle: 'Rear and side views' },
  { slug: 'glacier', label: 'Glacier', angle: 'Concept render', finish: 'glacier' },
  { slug: 'black', label: 'Black', angle: 'Rear and side views', finish: 'black' },
  { slug: 'silver', label: 'Silver', angle: 'Rear and side views', finish: 'silver' },
] satisfies readonly { slug: string; label: string; angle: string; finish?: string }[]

export type PhoneArt = (typeof phoneArt)[number]

export function phoneImage(phone: PhoneArt, full = false) {
  if (phone.slug === 'glacier' && full) return '/images/showcase-glacier.webp'
  return showroom + phone.slug + (full ? '-angles' : '') + '.webp'
}
