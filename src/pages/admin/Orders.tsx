import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Database, OrderStatus } from '../../types/database'
import { NewOrderForm } from './NewOrderForm'

type Business = Database['public']['Tables']['businesses']['Row']
type Order = Database['public']['Tables']['orders']['Row']

const STATUSES: OrderStatus[] = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']

export function AdminOrdersPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('business_id', business.id)
        .order('created_at', { ascending: false })
      if (!cancelled) {
        setOrders(data ?? [])
        setLoading(false)
      }
    }
    load()

    const channel = supabase
      .channel(`orders-list-${business.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `business_id=eq.${business.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders((prev) => [payload.new as Order, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setOrders((prev) => prev.map((o) => (o.id === (payload.new as Order).id ? (payload.new as Order) : o)))
          }
        },
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [business.id])

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    await supabase.from('orders').update({ status }).eq('id', orderId)
  }

  const visibleOrders = useMemo(
    () =>
      orders
        .filter((o) => filter === 'all' || o.status === filter)
        .filter(
          (o) =>
            !search ||
            o.customer_name.toLowerCase().includes(search.toLowerCase()) ||
            o.customer_phone.includes(search),
        ),
    [orders, filter, search],
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">Orders</h1>
        <button
          onClick={() => setShowNewOrder(true)}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
        >
          New order
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as OrderStatus | 'all')}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <input
          placeholder="Search name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>

      {loading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : visibleOrders.length === 0 ? (
        <p className="text-sm text-neutral-500">No orders match.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {visibleOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-neutral-200 px-4 py-3"
            >
              <div>
                <p className="font-medium text-neutral-900">{order.customer_name}</p>
                <p className="text-xs text-neutral-500">
                  {order.customer_phone} · {new Date(order.created_at).toLocaleString()} · {order.source}
                </p>
                {order.notes && <p className="text-xs text-neutral-500">Note: {order.notes}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-medium">₹{Number(order.total).toFixed(0)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    order.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {order.payment_status}
                </span>
                <select
                  value={order.status}
                  onChange={(e) => updateStatus(order.id, e.target.value as OrderStatus)}
                  className="rounded-md border border-neutral-300 px-2 py-1 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNewOrder && (
        <NewOrderForm
          business={business}
          onClose={() => setShowNewOrder(false)}
          onCreated={() => setShowNewOrder(false)}
        />
      )}
    </div>
  )
}
