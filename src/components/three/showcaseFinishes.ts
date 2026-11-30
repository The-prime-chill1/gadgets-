export const conceptFinishes = [
  { name: 'Burgundy', slug: 'burgundy', material: '#6e3543', swatch: '#8b4553' },
  { name: 'Glacier', slug: 'glacier', material: '#6f9bc0', swatch: '#99c4e5' },
  { name: 'Silver', slug: 'silver', material: '#b5b9c3', swatch: '#dce0e8' },
  { name: 'Black', slug: 'black', material: '#303036', swatch: '#3a3a42' },
] as const

export type ConceptFinish = typeof conceptFinishes[number]
export const conceptImage = (finish: ConceptFinish = conceptFinishes[0]) =>
  `/images/showcase-${finish.slug}.webp`

export const iphoneFinishes = [
  { model: 'iPhone 18 Pro Max concept', finishes: conceptFinishes.map(({name,swatch})=>({name,swatch})), to: '/product/iphone-18-concept' },
  { model: 'iPhone 17 Pro Max', finishes: [
    { name: 'Cosmic Orange', swatch: '#ed7a37' }, { name: 'Deep Blue', swatch: '#354364' }, { name: 'Silver', swatch: '#cfd0d2' },
  ], to: '/shop/phones?q=iPhone%2017%20Pro%20Max' },
  { model: 'iPhone 17', finishes: [
    { name: 'Lavender', swatch: '#c2b5d8' }, { name: 'Sage', swatch: '#a2af9a' }, { name: 'Mist Blue', swatch: '#acc2d8' },
    { name: 'White', swatch: '#f6f5f0' }, { name: 'Black', swatch: '#33343a' },
  ], to: '/shop/phones?q=iPhone%2017' },
  { model: 'iPhone Air', finishes: [
    { name: 'Sky Blue', swatch: '#b9cee1' }, { name: 'Light Gold', swatch: '#e9dab1' }, { name: 'Cloud White', swatch: '#f4f4ef' },
    { name: 'Space Black', swatch: '#303137' },
  ], to: '/shop/phones?q=iPhone%20Air' },
]
