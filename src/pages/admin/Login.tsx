import { useNavigate } from 'react-router-dom'
import { PhoneOtpForm } from '../../components/PhoneOtpForm'

export function AdminLoginPage() {
  const navigate = useNavigate()

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Order Nest for business</h1>
        <p className="mt-1 text-sm text-neutral-600">Sign in to manage your store.</p>
      </div>
      <PhoneOtpForm onVerified={() => navigate('/admin', { replace: true })} />
    </div>
  )
}
