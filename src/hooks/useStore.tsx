import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import type { CartLine } from '@/types/store'

const CART = 'cg-guest-cart'
const WISH = 'cg-guest-wishlist'
const COMPARE = 'cg-compare'
function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
function persist<T>(key: string, value: T) { localStorage.setItem(key, JSON.stringify(value)) }

type Store = {
  cart: CartLine[]; wishlist: string[]; compare: string[]; notice: string; clearNotice: () => void
  add: (id: string, quantity?: number, stock?: number) => void
  setLine: (id: string, quantity: number, saved?: boolean) => void
  toggleWish: (id: string) => void; toggleCompare: (id: string) => void
}
const Context = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState(() => read<CartLine[]>(CART, []))
  const [wishlist, setWishlist] = useState(() => read<string[]>(WISH, []))
  const [compare, setCompare] = useState(() => read<string[]>(COMPARE, []))
  const [notice, setNotice] = useState('')
  const lines = useRef(cart)
  const wishes = useRef(wishlist)
  lines.current = cart
  wishes.current = wishlist

  function setLine(id: string, quantity: number, saved = false) {
    const line = { variant_id: id, quantity: Math.max(0, Math.min(20, Math.floor(quantity))), saved }
    const next = [...lines.current]
    const index = next.findIndex(item => item.variant_id === id)
    if (index === -1) {
      if (line.quantity) next.push(line)
    } else if (line.quantity) {
      next[index] = line
    } else {
      next.splice(index, 1)
    }
    lines.current = next
    setCart(next)
    persist(CART, next)
  }
  function add(id: string, quantity = 1, stock = 20) {
    const existing = lines.current.find(l => l.variant_id === id)
    const available = Math.min(20, stock)
    if (available < 1 || (existing?.quantity ?? 0) >= available && !existing?.saved) { setNotice('The available quantity is already in your bag.'); return }
    setLine(id, Math.min(available, (existing?.quantity ?? 0) + quantity))
    setNotice('Added to your bag.')
  }
  function toggleWish(id: string) {
    const enabled = !wishes.current.includes(id)
    const next = enabled ? [...wishes.current, id] : wishes.current.filter(item => item !== id)
    wishes.current = next
    setWishlist(next)
    persist(WISH, next)
  }
  function toggleCompare(id: string) {
    if (!compare.includes(id) && compare.length === 4) { setNotice('Compare up to four products at a time.'); return }
    const next = compare.includes(id) ? compare.filter(item => item !== id) : [...compare, id]
    setCompare(next)
    persist(COMPARE, next)
    if (next.length > compare.length) setNotice('Added to compare.')
  }

  return <Context.Provider value={{ cart, wishlist, compare, notice, clearNotice: () => setNotice(''), add, setLine, toggleWish, toggleCompare }}>{children}</Context.Provider>
}

export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('StoreProvider is required.')
  return store
}
