import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { Database } from '../types/database'

type Business = Database['public']['Tables']['businesses']['Row']

/** Resolves the business the current logged-in admin belongs to (v1: one business per admin). */
export function useAdminBusiness() {
  const { user } = useAuth()
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!user) {
      setBusiness(null)
      setLoading(false)
      return
    }
    setLoading(true)
    const { data: membership } = await supabase
      .from('business_admins')
      .select('business_id')
      .eq('admin_id', user.id)
      .maybeSingle()

    if (!membership) {
      setBusiness(null)
      setLoading(false)
      return
    }

    const { data: biz } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', membership.business_id)
      .maybeSingle()

    setBusiness(biz)
    setLoading(false)
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { business, loading, refresh }
}
