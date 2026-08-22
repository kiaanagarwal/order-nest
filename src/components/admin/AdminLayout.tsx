import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/menu', label: 'Menu' },
  { to: '/admin/expenses', label: 'Expenses' },
  { to: '/admin/settings', label: 'Settings' },
]

export function AdminLayout({ business }: { business: Business }) {
  const { signOut } = useAuth()

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col border-r border-neutral-200 bg-neutral-50 px-4 py-6">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-wide text-neutral-400">Order Nest</p>
          <p className="truncate font-semibold text-neutral-900">{business.name}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => signOut()}
          className="mt-6 rounded-md px-3 py-2 text-left text-sm text-neutral-500 hover:bg-neutral-200"
        >
          Sign out
        </button>
      </aside>
      <main className="flex-1 overflow-y-auto bg-white px-8 py-6">
        <Outlet context={{ business }} />
      </main>
    </div>
  )
}
