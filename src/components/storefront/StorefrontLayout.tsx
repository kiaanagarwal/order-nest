import { useParams, Outlet, Link, useLocation } from 'react-router-dom'
import { useBusinessBySlug } from '../../hooks/useBusinessBySlug'
import { CartProvider, useCart } from '../../contexts/CartContext'
import { useAuth } from '../../contexts/AuthContext'

export function StorefrontLayout() {
  const { slug } = useParams<{ slug: string }>()
  const { business, loading, error } = useBusinessBySlug(slug)

  if (loading) return <p className="p-6 text-neutral-500">Loading store…</p>
  if (error || !business) return <p className="p-6 text-neutral-500">Store not found.</p>

  return (
    <CartProvider key={business.id}>
      <div className="mx-auto min-h-screen max-w-2xl px-4 pb-24">
        <StorefrontHeader businessName={business.name} slug={business.slug} />
        <Outlet context={{ business }} />
      </div>
    </CartProvider>
  )
}

function StorefrontHeader({ businessName, slug }: { businessName: string; slug: string }) {
  const { lines } = useCart()
  const { user } = useAuth()
  const location = useLocation()
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0)

  return (
    <header className="flex items-center justify-between border-b border-neutral-200 py-4">
      <Link to={`/store/${slug}`} className="text-lg font-semibold text-neutral-900">
        {businessName}
      </Link>
      <nav className="flex items-center gap-4 text-sm">
        <Link
          to={`/store/${slug}/orders`}
          className={location.pathname.endsWith('/orders') ? 'font-medium text-neutral-900' : 'text-neutral-500'}
        >
          {user ? 'My orders' : 'Sign in'}
        </Link>
        <Link to={`/store/${slug}/checkout`} className="relative text-neutral-500">
          Cart
          {itemCount > 0 && (
            <span className="ml-1 rounded-full bg-neutral-900 px-1.5 py-0.5 text-xs text-white">{itemCount}</span>
          )}
        </Link>
      </nav>
    </header>
  )
}
