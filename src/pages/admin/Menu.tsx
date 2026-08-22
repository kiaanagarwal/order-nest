import { useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type MenuItem = Database['public']['Tables']['menu_items']['Row']

export function AdminMenuPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<MenuItem[]>([])
  const [newCategoryName, setNewCategoryName] = useState('')
  const [showItemForm, setShowItemForm] = useState(false)

  const loadAll = async () => {
    const [{ data: cats }, { data: menuItems }] = await Promise.all([
      supabase.from('categories').select('*').eq('business_id', business.id).order('sort_order'),
      supabase.from('menu_items').select('*').eq('business_id', business.id).order('name'),
    ])
    setCategories(cats ?? [])
    setItems(menuItems ?? [])
  }

  useEffect(() => {
    loadAll()
  }, [business.id])

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return
    await supabase
      .from('categories')
      .insert({ business_id: business.id, name: newCategoryName.trim(), sort_order: categories.length })
    setNewCategoryName('')
    loadAll()
  }

  const toggleActive = async (item: MenuItem) => {
    await supabase.from('menu_items').update({ active: !item.active }).eq('id', item.id)
    loadAll()
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">Menu</h1>
        <button
          onClick={() => setShowItemForm(true)}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
        >
          Add item
        </button>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-medium text-neutral-900">Categories</h2>
        <form onSubmit={addCategory} className="mb-3 flex gap-2">
          <input
            placeholder="New category name"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
            Add category
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c.id} className="rounded-full bg-neutral-100 px-3 py-1 text-sm text-neutral-700">
              {c.name}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-medium text-neutral-900">Items</h2>
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-md border border-neutral-200 px-4 py-3"
            >
              <div>
                <p className={`font-medium ${item.active ? 'text-neutral-900' : 'text-neutral-400 line-through'}`}>
                  {item.name}
                </p>
                <p className="text-xs text-neutral-500">
                  ₹{item.price} price
                  {item.cost != null && ` · ₹${item.cost} cost`}
                </p>
              </div>
              <button
                onClick={() => toggleActive(item)}
                className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
              >
                {item.active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {showItemForm && (
        <MenuItemForm
          business={business}
          categories={categories}
          onClose={() => setShowItemForm(false)}
          onSaved={() => {
            setShowItemForm(false)
            loadAll()
          }}
        />
      )}
    </div>
  )
}

function MenuItemForm({
  business,
  categories,
  onClose,
  onSaved,
}: {
  business: Business
  categories: Category[]
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [cost, setCost] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.from('menu_items').insert({
      business_id: business.id,
      category_id: categoryId || null,
      name,
      description: description || null,
      price: Number(price),
      cost: cost ? Number(cost) : null,
    })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    onSaved()
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 px-4">
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-3 rounded-lg bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add menu item</h2>
          <button type="button" onClick={onClose} className="text-neutral-400">
            ✕
          </button>
        </div>
        <input
          required
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        <textarea
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <input
            required
            type="number"
            step="0.01"
            placeholder="Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Cost (optional)"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save item'}
        </button>
      </form>
    </div>
  )
}
