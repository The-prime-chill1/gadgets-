const productionOrigin = 'https://gadgets-chilltechltd.vercel.app'

export function getSiteOrigin(configuredUrl?: string) {
  return new URL(configuredUrl?.trim() || productionOrigin).origin
}

export const storeDepartments = [
  ['phones', 'Phones'],
  ['laptops', 'Laptops'],
  ['accessories', 'Accessories'],
  ['tablets', 'Tablets'],
  ['wearables', 'Wearables'],
  ['gaming', 'Gaming'],
]
