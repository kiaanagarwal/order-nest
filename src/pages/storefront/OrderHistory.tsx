import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'
import { PhoneOtpForm } from '../../components/PhoneOtpForm'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type Order = Database['public']['Tables']['orders']['Row']
type OrderItem = Database['public']['Tables']['order_items']['Row']
type MenuItem = Database['public']['Tables']['menu_items']['Row']

export function OrderHistoryPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const { user } = useAuth()
  const { addItem } = useCart()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, OrderItem[]>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    async function load() {
      setLoading(true)
      const { data: ordersData } = await supabase
        .from('orders')
        .select('*')
        .eq('business_id', business.id)
        .eq('customer_id', user!.id)
        .order('created_at', { ascending: false })

      if (cancelled) return
      setOrders(ordersData ?? [])

      if (ordersData && ordersData.length > 0) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('*')
          .in(
            'order_id',
            ordersData.map((o) => o.id),
          )
        if (!cancelled) {
          const grouped: Record<string, OrderItem[]> = {}
          for (const item of itemsData ?? []) {
            grouped[item.order_id] = [...(grouped[item.order_id] ?? []), item]
          }
          setItemsByOrder(grouped)
        }
      }
      setLoading(false)
    }
    load()

    return () => {
      cancelled = true
    }
  }, [business.id, user])

  if (!user) {
    return (
      <div className="py-10">
        <h1 className="mb-4 text-xl font-semibold text-neutral-900">Sign in to see your orders</h1>
        <PhoneOtpForm onVerified={() => {}} />
      </div>
    )
  }

  const reorder = async (orderId: string) => {
    const items = itemsByOrder[orderId] ?? []
    const menuItemIds = items.map((i) => i.menu_item_id).filter(Boolean) as string[]
    const { data: menuItems } = await supabase.from('menu_items').select('*').in('id', menuItemIds)
    const byId = new Map((menuItems ?? []).map((m: MenuItem) => [m.id, m]))
    for (const item of items) {
      const menuItem = item.menu_item_id ? byId.get(item.menu_item_id) : null
      if (menuItem && menuItem.active) {
        for (let i = 0; i < item.qty; i++) addItem(menuItem)
      }
    }
    navigate(`/store/${business.slug}/checkout`)
  }

  return (
    <div className="flex flex-col gap-4 py-6">
      <h1 className="text-xl font-semibold text-neutral-900">Your orders</h1>
      {loading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-neutral-500">No orders yet with {business.name}.</p>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="rounded-md border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-500">{new Date(order.created_at).toLocaleString()}</span>
              <span className="text-sm font-medium">{order.status.replace(/_/g, ' ')}</span>
            </div>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-neutral-700">
              {(itemsByOrder[order.id] ?? []).map((item) => (
                <li key={item.id}>
                  {item.qty} × {item.name_snapshot}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-medium">₹{Number(order.total).toFixed(0)}</span>
              <button
                onClick={() => reorder(order.id)}
                className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
              >
                Reorder
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
