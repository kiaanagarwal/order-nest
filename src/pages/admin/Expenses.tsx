import { useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type Business = Database['public']['Tables']['businesses']['Row']
type Expense = Database['public']['Tables']['expenses']['Row']

export function AdminExpensesPage() {
  const { business } = useOutletContext<{ business: Business }>()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('business_id', business.id)
      .order('date', { ascending: false })
    setExpenses(data ?? [])
  }

  useEffect(() => {
    load()
  }, [business.id])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!category || !amount) {
      setError('Category and amount are required.')
      return
    }
    setError(null)
    const { error } = await supabase.from('expenses').insert({
      business_id: business.id,
      date,
      category,
      amount: Number(amount),
      note: note || null,
    })
    if (error) {
      setError(error.message)
      return
    }
    setCategory('')
    setAmount('')
    setNote('')
    load()
  }

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Expenses</h1>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
        <label className="text-sm text-neutral-600">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 block rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm text-neutral-600">
          Category
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Ingredients"
            className="mt-1 block rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm text-neutral-600">
          Amount
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 block w-28 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex-1 text-sm text-neutral-600">
          Note
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white">
          Add expense
        </button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <p className="text-sm text-neutral-500">Total logged: ₹{total.toFixed(0)}</p>

      <div className="flex flex-col gap-2">
        {expenses.map((exp) => (
          <div
            key={exp.id}
            className="flex items-center justify-between rounded-md border border-neutral-200 px-4 py-3 text-sm"
          >
            <span>{exp.date}</span>
            <span>{exp.category}</span>
            <span className="text-neutral-500">{exp.note}</span>
            <span className="font-medium">₹{Number(exp.amount).toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
