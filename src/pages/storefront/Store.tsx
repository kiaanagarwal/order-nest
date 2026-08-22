import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../contexts/CartContext'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type MenuItem = Database['public']['Tables']['menu_items']['Row']

export function StorePage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<MenuItem[]>([])
  const [search, setSearch] = useState('')
  const { lines, addItem, setQty } = useCart()

  useEffect(() => {
    Promise.all([
      supabase.from('categories').select('*').eq('business_id', business.id).order('sort_order'),
      supabase.from('menu_items').select('*').eq('business_id', business.id).eq('active', true).order('name'),
    ]).then(([{ data: cats }, { data: menuItems }]) => {
      setCategories(cats ?? [])
      setItems(menuItems ?? [])
    })
  }, [business.id])

  const qtyFor = (itemId: string) => lines.find((l) => l.item.id === itemId)?.qty ?? 0

  const filteredItems = items.filter((item) =>
    !search || item.name.toLowerCase().includes(search.toLowerCase()),
  )

  const groups: Array<{ category: Category | null; items: MenuItem[] }> = [
    ...categories.map((c) => ({ category: c, items: filteredItems.filter((i) => i.category_id === c.id) })),
    { category: null, items: filteredItems.filter((i) => !i.category_id) },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="flex flex-col gap-6 py-6">
      <input
        placeholder="Search menu"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />

      {groups.length === 0 && <p className="text-sm text-neutral-500">No items yet.</p>}

      {groups.map((group) => (
        <section key={group.category?.id ?? 'uncategorized'}>
          <h2 className="mb-2 text-lg font-medium text-neutral-900">
            {group.category?.name ?? 'Other'}
          </h2>
          <div className="flex flex-col gap-2">
            {group.items.map((item) => {
              const qty = qtyFor(item.id)
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-md border border-neutral-200 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-neutral-900">{item.name}</p>
                    {item.description && <p className="text-sm text-neutral-500">{item.description}</p>}
                    <p className="text-sm text-neutral-700">₹{item.price}</p>
                  </div>
                  {qty === 0 ? (
                    <button
                      onClick={() => addItem(item)}
                      className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white"
                    >
                      Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setQty(item.id, qty - 1)}
                        className="h-7 w-7 rounded-md border border-neutral-300"
                      >
                        −
                      </button>
                      <span className="w-4 text-center">{qty}</span>
                      <button
                        onClick={() => setQty(item.id, qty + 1)}
                        className="h-7 w-7 rounded-md border border-neutral-300"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
