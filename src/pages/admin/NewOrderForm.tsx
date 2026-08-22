import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type MenuItem = Database['public']['Tables']['menu_items']['Row']

export function NewOrderForm({
  business,
  onClose,
  onCreated,
}: {
  business: Business
  onClose: () => void
  onCreated: () => void
}) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [qtyByItem, setQtyByItem] = useState<Record<string, number>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('menu_items')
      .select('*')
      .eq('business_id', business.id)
      .eq('active', true)
      .then(({ data }) => setMenuItems(data ?? []))
  }, [business.id])

  const total = menuItems.reduce((sum, item) => sum + item.price * (qtyByItem[item.id] ?? 0), 0)

  const handleSubmit = async () => {
    const lines = menuItems.filter((item) => (qtyByItem[item.id] ?? 0) > 0)
    if (!customerName || !customerPhone || lines.length === 0) {
      setError('Customer name, phone, and at least one item are required.')
      return
    }
    setBusy(true)
    setError(null)

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        business_id: business.id,
        customer_name: customerName,
        customer_phone: customerPhone,
        notes: notes || null,
        total,
        source: 'admin_manual',
      })
      .select()
      .single()

    if (orderError || !order) {
      setBusy(false)
      setError(orderError?.message ?? 'Could not create order')
      return
    }

    const { error: itemsError } = await supabase.from('order_items').insert(
      lines.map((item) => ({
        order_id: order.id,
        menu_item_id: item.id,
        name_snapshot: item.name,
        qty: qtyByItem[item.id],
        price_snapshot: item.price,
      })),
    )

    setBusy(false)
    if (itemsError) {
      setError(itemsError.message)
      return
    }
    onCreated()
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 px-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-lg bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">New order</h2>
          <button onClick={onClose} className="text-neutral-400">
            ✕
          </button>
        </div>

        <div className="flex gap-3">
          <input
            placeholder="Customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-col gap-2">
          {menuItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <span>
                {item.name} — ₹{item.price}
              </span>
              <input
                type="number"
                min={0}
                value={qtyByItem[item.id] ?? 0}
                onChange={(e) =>
                  setQtyByItem((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                }
                className="w-16 rounded-md border border-neutral-300 px-2 py-1 text-right"
              />
            </div>
          ))}
        </div>

        <textarea
          placeholder="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />

        <div className="flex items-center justify-between">
          <span className="font-medium">Total: ₹{total.toFixed(0)}</span>
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>

        <button
          onClick={handleSubmit}
          disabled={busy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save order'}
        </button>
      </div>
    </div>
  )
}
