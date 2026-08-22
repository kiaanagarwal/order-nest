import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function AdminOnboardingPage({ onCreated }: { onCreated: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleNameChange = (value: string) => {
    setName(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError(null)
    setBusy(true)

    const { data: business, error: bizError } = await supabase
      .from('businesses')
      .insert({ name, slug, contact_phone: contactPhone || null })
      .select()
      .single()

    if (bizError || !business) {
      setBusy(false)
      setError(bizError?.message ?? 'Could not create business')
      return
    }

    const { error: memberError } = await supabase
      .from('business_admins')
      .insert({ business_id: business.id, admin_id: user.id, role: 'owner' })

    setBusy(false)
    if (memberError) {
      setError(memberError.message)
      return
    }

    onCreated()
    navigate('/admin', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Set up your store</h1>
        <p className="mt-1 text-sm text-neutral-600">
          This takes a couple of minutes — you can change everything later in Settings.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="text-sm font-medium text-neutral-700">
          Business name
          <input
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
            placeholder="Green Valley Foods"
          />
        </label>
        <label className="text-sm font-medium text-neutral-700">
          Store link slug
          <div className="mt-1 flex items-center rounded-md border border-neutral-300 px-3 py-2 text-base">
            <span className="text-neutral-400">ordernest.app/store/</span>
            <input
              required
              value={slug}
              onChange={(e) => {
                setSlug(slugify(e.target.value))
                setSlugTouched(true)
              }}
              className="min-w-0 flex-1 outline-none"
            />
          </div>
        </label>
        <label className="text-sm font-medium text-neutral-700">
          Contact / WhatsApp number
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
            placeholder="+91XXXXXXXXXX"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Creating…' : 'Create store'}
        </button>
      </form>
    </div>
  )
}
