import { useState, type FormEvent } from 'react'
import { useAuth } from '../contexts/AuthContext'

export function PhoneOtpForm({ onVerified }: { onVerified: () => void }) {
  const { sendOtp, verifyOtp } = useAuth()
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [stage, setStage] = useState<'phone' | 'otp'>('phone')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { error } = await sendOtp(phone)
    setBusy(false)
    if (error) {
      setError(error)
      return
    }
    setStage('otp')
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { error } = await verifyOtp(phone, otp)
    setBusy(false)
    if (error) {
      setError(error)
      return
    }
    onVerified()
  }

  if (stage === 'phone') {
    return (
      <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
        <label className="text-sm font-medium text-neutral-700">
          Phone number
          <input
            type="tel"
            required
            placeholder="+91XXXXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Sending…' : 'Send code'}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleVerify} className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600">Enter the code sent to {phone}</p>
      <label className="text-sm font-medium text-neutral-700">
        Verification code
        <input
          type="text"
          required
          inputMode="numeric"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
      >
        {busy ? 'Verifying…' : 'Verify & continue'}
      </button>
      <button type="button" onClick={() => setStage('phone')} className="text-sm text-neutral-500">
        Use a different number
      </button>
    </form>
  )
}
