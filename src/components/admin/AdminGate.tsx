import { useAuth } from '../../contexts/AuthContext'
import { useAdminBusiness } from '../../hooks/useAdminBusiness'
import { AdminLoginPage } from '../../pages/admin/Login'
import { AdminOnboardingPage } from '../../pages/admin/Onboarding'
import { AdminLayout } from './AdminLayout'

export function AdminGate() {
  const { user, loading: authLoading } = useAuth()
  const { business, loading: businessLoading, refresh } = useAdminBusiness()

  if (authLoading) return <FullPageLoading />
  if (!user) return <AdminLoginPage />
  if (businessLoading) return <FullPageLoading />
  if (!business) return <AdminOnboardingPage onCreated={refresh} />

  return <AdminLayout business={business} />
}

function FullPageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center text-neutral-400">Loading…</div>
  )
}
