import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Database } from '../types/database'

type MenuItem = Database['public']['Tables']['menu_items']['Row']

export interface CartLine {
  item: MenuItem
  qty: number
}

interface CartContextValue {
  lines: CartLine[]
  addItem: (item: MenuItem) => void
  removeItem: (itemId: string) => void
  setQty: (itemId: string, qty: number) => void
  clear: () => void
  total: number
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([])

  const addItem = (item: MenuItem) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.item.id === item.id)
      if (existing) {
        return prev.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l))
      }
      return [...prev, { item, qty: 1 }]
    })
  }

  const removeItem = (itemId: string) => {
    setLines((prev) => prev.filter((l) => l.item.id !== itemId))
  }

  const setQty = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeItem(itemId)
      return
    }
    setLines((prev) => prev.map((l) => (l.item.id === itemId ? { ...l, qty } : l)))
  }

  const clear = () => setLines([])

  const total = useMemo(
    () => lines.reduce((sum, l) => sum + l.item.price * l.qty, 0),
    [lines],
  )

  return (
    <CartContext.Provider value={{ lines, addItem, removeItem, setQty, clear, total }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
