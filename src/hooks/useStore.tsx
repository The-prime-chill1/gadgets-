import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { getCart, getWishlist, writeCartLine, writeWish } from '@/services/customer'
import { useAuth } from './useAuth'
import type { CartLine } from '@/types/store'

const CART = 'cg-guest-cart'
const WISH = 'cg-guest-wishlist'
const COMPARE = 'cg-compare'
function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
function persist<T>(key: string, value: T) { localStorage.setItem(key, JSON.stringify(value)) }

type Store = {
  cart: CartLine[]; wishlist: string[]; compare: string[]; busy: boolean; notice: string; clearNotice: () => void
  add: (id: string, quantity?: number, stock?: number) => void
  setLine: (id: string, quantity: number, saved?: boolean) => void
  toggleWish: (id: string) => void; toggleCompare: (id: string) => void
}
const Context = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const uid = user?.id
  const [cart, setCart] = useState(() => read<CartLine[]>(CART, []))
  const [wishlist, setWishlist] = useState(() => read<string[]>(WISH, []))
  const [compare, setCompare] = useState(() => read<string[]>(COMPARE, []))
  const [notice, setNotice] = useState('')
  const [loaded, setLoaded] = useState<string | undefined>()
  const queue = useRef(Promise.resolve())
  const lines = useRef(cart)
  const wishes = useRef(wishlist)
  lines.current = cart
  wishes.current = wishlist
  useEffect(() => {
    let alive = true
    if (loading) return
    if (!uid) {
      setCart(read<CartLine[]>(CART, []))
      setWishlist(read<string[]>(WISH, []))
      setLoaded(undefined)
      return
    }
    queue.current = queue.current.then(async () => {
      try {
        const [remote, saved] = await Promise.all([getCart(uid), getWishlist(uid)])
        const guestLines = read<CartLine[]>(CART, [])
        const guestWishes = read<string[]>(WISH, [])
        const merged = new Map(remote.map(item => [item.variant_id, item]))
        for (const guest of guestLines) {
          const stored = merged.get(guest.variant_id)
          const combined = { ...guest, quantity: Math.max(guest.quantity, stored?.quantity ?? 0), saved: guest.saved && (stored?.saved ?? true) }
          await writeCartLine(uid, combined)
          merged.set(guest.variant_id, combined)
          persist(CART, read<CartLine[]>(CART, []).filter(line => line.variant_id !== guest.variant_id))
        }
        for (const id of guestWishes) {
          await writeWish(uid, id, true)
          persist(WISH, read<string[]>(WISH, []).filter(item => item !== id))
        }
        if (alive) { setCart([...merged.values()]); setWishlist([...new Set([...saved, ...guestWishes])]); setLoaded(uid) }
      } catch (error) {
        if (alive) {
          setNotice('Your account selections could not sync. ' + (error as Error).message)
          setCart(read<CartLine[]>(`cg-cart-${uid}`, []))
          setWishlist(read<string[]>(`cg-wish-${uid}`, []))
          setLoaded(uid)
        }
      }
    })
    return () => { alive = false }
  }, [uid, loading])

  const busy = loading || uid !== loaded
  function setLine(id: string, quantity: number, saved = false) {
    if (busy) { setNotice('Your bag is still syncing.'); return }
    const line = { variant_id: id, quantity: Math.max(0, Math.min(20, Math.floor(quantity))), saved }
    const previous = lines.current
    const next = line.quantity ? [...previous.filter(l => l.variant_id !== id), line] : previous.filter(l => l.variant_id !== id)
    lines.current = next
    setCart(next)
    persist(uid ? `cg-cart-${uid}` : CART, next)
    if (uid) queue.current = queue.current.then(() => writeCartLine(uid, line)).then(() => undefined).catch(error => { setNotice('Bag sync failed. ' + error.message) })
  }
  function add(id: string, quantity = 1, stock = 20) {
    if (busy) { setNotice('Your bag is still syncing.'); return }
    const existing = lines.current.find(l => l.variant_id === id)
    const available = Math.min(20, stock)
    if (available < 1 || (existing?.quantity ?? 0) >= available && !existing?.saved) { setNotice('The available quantity is already in your bag.'); return }
    setLine(id, Math.min(available, (existing?.quantity ?? 0) + quantity))
    setNotice('Added to your bag.')
  }
  function toggleWish(id: string) {
    if (busy) { setNotice('Your wishlist is still syncing.'); return }
    const enabled = !wishes.current.includes(id)
    const next = enabled ? [...wishes.current, id] : wishes.current.filter(item => item !== id)
    wishes.current = next
    setWishlist(next)
    persist(uid ? `cg-wish-${uid}` : WISH, next)
    if (uid) queue.current = queue.current.then(() => writeWish(uid, id, enabled)).then(() => undefined).catch(error => { setNotice('Wishlist sync failed. ' + error.message) })
  }
  function toggleCompare(id: string) {
    if (!compare.includes(id) && compare.length === 4) { setNotice('Compare up to four products at a time.'); return }
    const next = compare.includes(id) ? compare.filter(item => item !== id) : [...compare, id]
    setCompare(next)
    persist(COMPARE, next)
    if (next.length > compare.length) setNotice('Added to compare.')
  }

  return <Context.Provider value={{ cart, wishlist, compare, busy, notice, clearNotice: () => setNotice(''), add, setLine, toggleWish, toggleCompare }}>{children}</Context.Provider>
}

export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('StoreProvider is required.')
  return store
}
