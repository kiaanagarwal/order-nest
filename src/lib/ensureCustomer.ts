import { supabase } from './supabase'
import type { User } from '@supabase/supabase-js'

/** Creates the customers row for a newly-verified auth user if it doesn't exist yet. */
export async function ensureCustomerRecord(user: User) {
  const phone = user.phone ?? ''
  await supabase.from('customers').upsert({ id: user.id, phone }, { onConflict: 'id', ignoreDuplicates: true })
}
