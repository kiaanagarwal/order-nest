import { useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']

export function AdminSettingsPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [name, setName] = useState(business.name)
  const [contactPhone, setContactPhone] = useState(business.contact_phone ?? '')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const storeUrl = `${window.location.origin}/store/${business.slug}`

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const { error } = await supabase
      .from('businesses')
      .update({ name, contact_phone: contactPhone || null })
      .eq('id', business.id)
    if (error) {
      setError(error.message)
      return
    }
    setSaved(true)
  }

  return (
    <div className="flex max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Store settings</h1>

      <div className="rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3">
        <p className="text-xs text-neutral-500">Your customer ordering link</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <code className="text-sm text-neutral-800">{storeUrl}</code>
          <button
            onClick={() => navigator.clipboard.writeText(storeUrl)}
            className="rounded-md border border-neutral-300 px-2 py-1 text-xs"
          >
            Copy
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="text-sm font-medium text-neutral-700">
          Business name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        <label className="text-sm font-medium text-neutral-700">
          Contact / WhatsApp number
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        <p className="text-xs text-neutral-400">
          Store link slug ({business.slug}) can't be changed here yet.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && <p className="text-sm text-green-600">Saved.</p>}
        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-white">
          Save changes
        </button>
      </form>
    </div>
  )
}
