// Hand-written to match supabase/migrations/0001_init_schema.sql.
// Once the Supabase project exists, regenerate this file with:
//   supabase gen types typescript --project-id <ref> > src/types/database.ts

export type OrderStatus = 'pending' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled'
export type PaymentStatus = 'unpaid' | 'paid'
export type OrderSource = 'customer_app' | 'admin_manual' | 'whatsapp_parsed'
export type AdminRole = 'owner' | 'staff'

export interface Database {
  public: {
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
    Tables: {
      businesses: {
        Row: {
          id: string
          name: string
          slug: string
          contact_phone: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          contact_phone?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['businesses']['Insert']>
        Relationships: []
      }
      business_admins: {
        Row: {
          id: string
          business_id: string
          admin_id: string
          role: AdminRole
        }
        Insert: {
          id?: string
          business_id: string
          admin_id: string
          role?: AdminRole
        }
        Update: Partial<Database['public']['Tables']['business_admins']['Insert']>
        Relationships: []
      }
      customers: {
        Row: {
          id: string
          phone: string
          name: string | null
          created_at: string
        }
        Insert: {
          id: string
          phone: string
          name?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['customers']['Insert']>
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          business_id: string
          name: string
          sort_order: number
        }
        Insert: {
          id?: string
          business_id: string
          name: string
          sort_order?: number
        }
        Update: Partial<Database['public']['Tables']['categories']['Insert']>
        Relationships: []
      }
      menu_items: {
        Row: {
          id: string
          business_id: string
          category_id: string | null
          name: string
          description: string | null
          price: number
          cost: number | null
          active: boolean
          image_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          category_id?: string | null
          name: string
          description?: string | null
          price: number
          cost?: number | null
          active?: boolean
          image_url?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['menu_items']['Insert']>
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          business_id: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          status: OrderStatus
          payment_status: PaymentStatus
          notes: string | null
          total: number
          created_at: string
          source: OrderSource
          payment_link_url: string | null
        }
        Insert: {
          id?: string
          business_id: string
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          status?: OrderStatus
          payment_status?: PaymentStatus
          notes?: string | null
          total: number
          created_at?: string
          source?: OrderSource
          payment_link_url?: string | null
        }
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          menu_item_id: string | null
          name_snapshot: string
          qty: number
          price_snapshot: number
        }
        Insert: {
          id?: string
          order_id: string
          menu_item_id?: string | null
          name_snapshot: string
          qty: number
          price_snapshot: number
        }
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>
        Relationships: []
      }
      expenses: {
        Row: {
          id: string
          business_id: string
          date: string
          category: string
          amount: number
          note: string | null
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          date: string
          category: string
          amount: number
          note?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['expenses']['Insert']>
        Relationships: []
      }
      customer_addresses: {
        Row: {
          id: string
          customer_id: string
          label: string | null
          address_text: string
          is_default: boolean
          created_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          label?: string | null
          address_text: string
          is_default?: boolean
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['customer_addresses']['Insert']>
        Relationships: []
      }
    }
  }
}
