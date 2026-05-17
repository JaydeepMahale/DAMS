import { useEffect, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import client from '../../api/client'

const CATEGORY_STYLES = {
  medication: 'bg-blue-100 text-blue-700',
  meal: 'bg-orange-100 text-orange-700',
  exercise: 'bg-green-100 text-green-700',
  wellness: 'bg-purple-100 text-purple-700',
  general: 'bg-slate-100 text-slate-600',
}

export default function DailyRoutine() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ time: '09:00', title: '', category: 'general' })
  const [showForm, setShowForm] = useState(false)

  const load = () => {
    setLoading(true)
    client
      .get('/patient/routine')
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const toggle = async (item) => {
    const { data } = await client.patch(`/patient/routine/${item.id}`, {
      completed: !item.completed,
    })
    setItems((prev) => prev.map((i) => (i.id === item.id ? data : i)))
  }

  const add = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    await client.post('/patient/routine', form)
    setForm({ time: '09:00', title: '', category: 'general' })
    setShowForm(false)
    load()
  }

  const remove = async (id) => {
    await client.delete(`/patient/routine/${id}`)
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  const completedCount = items.filter((i) => i.completed).length
  const progress = items.length ? Math.round((completedCount / items.length) * 100) : 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Daily Routine</h2>
        <p className="text-slate-500">Track medications, meals, and wellness habits</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-medium text-slate-700">Today&apos;s progress</span>
          <span className="text-primary-600">{completedCount}/{items.length} done</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-primary-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {showForm && (
        <form onSubmit={add} className="rounded-xl border border-primary-200 bg-white p-4 shadow-sm space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="time"
              className="input"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              required
            />
            <select
              className="input"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="medication">Medication</option>
              <option value="meal">Meal</option>
              <option value="exercise">Exercise</option>
              <option value="wellness">Wellness</option>
              <option value="general">General</option>
            </select>
            <input
              className="input sm:col-span-1"
              placeholder="Activity title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Save</button>
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 py-3 text-sm font-medium text-slate-600 hover:border-primary-300 hover:text-primary-600"
      >
        <Plus className="h-4 w-4" />
        Add routine item
      </button>

      {loading ? (
        <p className="text-center text-slate-500">Loading routine...</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-center gap-4 rounded-xl border bg-white p-4 shadow-sm transition ${
                item.completed ? 'border-slate-100 opacity-70' : 'border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(item)}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition ${
                  item.completed
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-slate-300 hover:border-primary-400'
                }`}
              >
                {item.completed && <Check className="h-4 w-4" />}
              </button>
              <span className="w-14 shrink-0 text-sm font-semibold text-slate-700">{item.time}</span>
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${item.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                  {item.title}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs capitalize ${
                    CATEGORY_STYLES[item.category] || CATEGORY_STYLES.general
                  }`}
                >
                  {item.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
