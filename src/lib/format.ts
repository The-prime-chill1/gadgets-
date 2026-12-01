export const money = (minor: number, currency = 'NGN') =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100)
export function priceInMinorUnits(value?: string) {
  const amount = Number(value)
  return value?.trim() && Number.isFinite(amount) && amount >= 0 && amount <= 21474836.47 ? Math.round(amount * 100) : null
}
export const titleCase = (value: string) => value.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())
export const conditionLabel = (value: string) => ({ new: 'Brand New', 'uk-used': 'UK Used', used: 'Used' })[value] ?? value
export const phoneDigits = (value: string) => {
  const digits = value.replace(/\D/g, '')
  return digits.length === 11 && digits.startsWith('0') ? '234' + digits.slice(1) : digits
}
export const whatsapp = (phone: string, message?: string) => `https://wa.me/${phoneDigits(phone)}${message ? '?text=' + encodeURIComponent(message) : ''}`
export const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const summary = (options: Record<string, string>) => Object.entries(options).filter(([,v]) => v).map(([k,v]) => `${titleCase(k)}: ${v}`).join(' · ')
