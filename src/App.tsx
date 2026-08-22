import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { AdminGate } from './components/admin/AdminGate'
import { AdminDashboardPage } from './pages/admin/Dashboard'
import { AdminOrdersPage } from './pages/admin/Orders'
import { AdminMenuPage } from './pages/admin/Menu'
import { AdminExpensesPage } from './pages/admin/Expenses'
import { AdminSettingsPage } from './pages/admin/Settings'
import { StorefrontLayout } from './components/storefront/StorefrontLayout'
import { StorePage } from './pages/storefront/Store'
import { CheckoutPage } from './pages/storefront/Checkout'
import { OrderHistoryPage } from './pages/storefront/OrderHistory'

function HomePage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold text-neutral-900">Order Nest</h1>
      <p className="text-neutral-600">
        Ordering for food businesses. Customers order via a store's own link — there's no general
        storefront directory here.
      </p>
      <Link to="/admin" className="rounded-md bg-neutral-900 px-4 py-2 text-white">
        Business sign in
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/admin" element={<AdminGate />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="menu" element={<AdminMenuPage />} />
          <Route path="expenses" element={<AdminExpensesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        <Route path="/store/:slug" element={<StorefrontLayout />}>
          <Route index element={<StorePage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrderHistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
