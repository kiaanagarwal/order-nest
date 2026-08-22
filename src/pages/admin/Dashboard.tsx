import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type Order = Database['public']['Tables']['orders']['Row']
type MenuItem = Database['public']['Tables']['menu_items']['Row']

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

const MARGIN_THRESHOLD = 0.25 // flag items with margin below 25%

export function AdminDashboardPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [orders, setOrders] = useState<Order[]>([])
  const [expenseTotal, setExpenseTotal] = useState(0)
  const [lowMarginItems, setLowMarginItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      const since = new Date()
      since.setDate(since.getDate() - 30)

      const [{ data: ordersData }, { data: expensesData }, { data: menuData }] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('business_id', business.id)
          .gte('created_at', since.toISOString())
          .order('created_at', { ascending: false }),
        supabase
          .from('expenses')
          .select('amount, date')
          .eq('business_id', business.id)
          .gte('date', since.toISOString().slice(0, 10)),
        supabase.from('menu_items').select('*').eq('business_id', business.id).eq('active', true),
      ])

      if (cancelled) return
      setOrders(ordersData ?? [])
      setExpenseTotal((expensesData ?? []).reduce((sum, e) => sum + Number(e.amount), 0))
      setLowMarginItems(
        (menuData ?? []).filter((item) => {
          if (item.cost == null || item.price <= 0) return false
          const margin = (item.price - item.cost) / item.price
          return margin < MARGIN_THRESHOLD
        }),
      )
      setLoading(false)
    }

    load()

    const channel = supabase
      .channel(`orders-${business.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders', filter: `business_id=eq.${business.id}` },
        (payload) => setOrders((prev) => [payload.new as Order, ...prev]),
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [business.id])

  if (loading) return <p className="text-neutral-500">Loading…</p>

  const today = startOfDay(new Date())
  const weekAgo = new Date(today)
  weekAgo.setDate(weekAgo.getDate() - 7)

  const revenueSince = (since: Date) =>
    orders
      .filter((o) => new Date(o.created_at) >= since && o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total), 0)

  const revenueToday = revenueSince(today)
  const revenueWeek = revenueSince(weekAgo)
  const revenueMonth = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total), 0)
  const profit = revenueMonth - expenseTotal

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Revenue today" value={`₹${revenueToday.toFixed(0)}`} />
        <StatCard label="Revenue this week" value={`₹${revenueWeek.toFixed(0)}`} />
        <StatCard label="Revenue (30d)" value={`₹${revenueMonth.toFixed(0)}`} />
        <StatCard label="Profit (30d)" value={`₹${profit.toFixed(0)}`} />
      </div>

      <section>
        <h2 className="mb-2 text-lg font-medium text-neutral-900">Margin flags</h2>
        {lowMarginItems.length === 0 ? (
          <p className="text-sm text-neutral-500">No items below the {MARGIN_THRESHOLD * 100}% margin threshold.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lowMarginItems.map((item) => {
              const margin = ((item.price - (item.cost ?? 0)) / item.price) * 100
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm"
                >
                  <span>{item.name}</span>
                  <span className="text-amber-700">{margin.toFixed(0)}% margin</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-medium text-neutral-900">Recent orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-neutral-500">No orders yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {orders.slice(0, 10).map((order) => (
              <li
                key={order.id}
                className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm"
              >
                <span>{order.customer_name}</span>
                <span className="text-neutral-500">{order.status}</span>
                <span>₹{Number(order.total).toFixed(0)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 px-4 py-3">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-neutral-900">{value}</p>
    </div>
  )
}
