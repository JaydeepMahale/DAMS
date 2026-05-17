import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import client from '../../api/client'

const STATUS_COLORS = {
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-red-100 text-red-700',
}

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState([])

  useEffect(() => {
    client.get('/appointments').then((r) => setAppointments(r.data))
  }, [])

  const cancel = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'cancelled' })
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)))
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">My Appointments</h2>
      <div className="space-y-4">
        {appointments.map((a) => (
          <article key={a.id} className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-lg">{a.doctor_name}</p>
              <p className="text-sm text-slate-500">{a.specialty}</p>
              <p className="mt-1 text-sm text-slate-600">{a.reason || 'General consultation'}</p>
            </div>
            <div className="text-right">
              <p className="font-medium">{format(new Date(a.scheduled_at), 'EEEE, MMM d · h:mm a')}</p>
              <p className="text-sm capitalize text-slate-500">{a.appointment_type.replace('_', ' ')}</p>
              <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-medium ${STATUS_COLORS[a.status] || ''}`}>
                {a.status}
              </span>
            </div>
            {['scheduled', 'confirmed'].includes(a.status) && (
              <button onClick={() => cancel(a.id)} className="btn-secondary text-red-600">
                Cancel
              </button>
            )}
          </article>
        ))}
        {appointments.length === 0 && <p className="text-slate-500">No appointments yet.</p>}
      </div>
    </div>
  )
}
