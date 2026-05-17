import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import client from '../../api/client'

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([])

  useEffect(() => {
    client.get('/appointments').then((r) => setAppointments(r.data))
  }, [])

  const confirm = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'confirmed' })
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'confirmed' } : a)))
  }

  const complete = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'completed' })
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'completed' } : a)))
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Schedule</h2>
      <div className="space-y-4">
        {appointments.map((a) => (
          <article key={a.id} className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{a.patient_name}</p>
              <p className="text-sm text-slate-500">{format(new Date(a.scheduled_at), 'PPpp')}</p>
              <p className="text-sm">{a.reason}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize">{a.status}</span>
            <div className="flex gap-2">
              {a.status === 'scheduled' && (
                <button onClick={() => confirm(a.id)} className="btn-primary">Confirm</button>
              )}
              {a.status === 'confirmed' && (
                <button onClick={() => complete(a.id)} className="btn-secondary">Mark complete</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
