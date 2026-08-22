import { useState, type FormEvent } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { ensureCustomerRecord } from '../../lib/ensureCustomer'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'
import { PhoneOtpForm } from '../../components/PhoneOtpForm'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']

export function CheckoutPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const { user } = useAuth()
  const { lines, total, clear } = useCart()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!user) {
    return (
      <div className="py-10">
        <h1 className="mb-4 text-xl font-semibold text-neutral-900">Sign in to check out</h1>
        <PhoneOtpForm onVerified={() => {}} />
      </div>
    )
  }

  if (lines.length === 0) {
    return <p className="py-10 text-sm text-neutral-500">Your cart is empty.</p>
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name || !address) {
      setError('Name and delivery address are required.')
      return
    }
    setBusy(true)
    setError(null)

    await ensureCustomerRecord(user)

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        business_id: business.id,
        customer_id: user.id,
        customer_name: name,
        customer_phone: user.phone ?? '',
        notes: [address, notes].filter(Boolean).join(' — ') || null,
        total,
        source: 'customer_app',
      })
      .select()
      .single()

    if (orderError || !order) {
      setBusy(false)
      setError(orderError?.message ?? 'Could not place order')
      return
    }

    const { error: itemsError } = await supabase.from('order_items').insert(
      lines.map((l) => ({
        order_id: order.id,
        menu_item_id: l.item.id,
        name_snapshot: l.item.name,
        qty: l.qty,
        price_snapshot: l.item.price,
      })),
    )

    setBusy(false)
    if (itemsError) {
      setError(itemsError.message)
      return
    }

    clear()
    navigate(`/store/${business.slug}/orders`, { replace: true })
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      <h1 className="text-xl font-semibold text-neutral-900">Checkout</h1>

      <div className="flex flex-col gap-2 rounded-md border border-neutral-200 p-4">
        {lines.map((l) => (
          <div key={l.item.id} className="flex justify-between text-sm">
            <span>
              {l.qty} × {l.item.name}
            </span>
            <span>₹{(l.qty * l.item.price).toFixed(0)}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 font-medium">
          <span>Total</span>
          <span>₹{total.toFixed(0)}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          required
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        <textarea
          required
          placeholder="Delivery address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        <textarea
          placeholder="Order notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Placing order…' : `Place order — ₹${total.toFixed(0)}`}
        </button>
      </form>
    </div>
  )
}
