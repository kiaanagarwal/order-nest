import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Database } from '../types/database'

type Business = Database['public']['Tables']['businesses']['Row']

export function useBusinessBySlug(slug: string | undefined) {
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setLoading(true)
    supabase
      .from('businesses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        setBusiness(data)
        setError(error?.message ?? (data ? null : 'Store not found'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  return { business, loading, error }
}
