import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Check, Eye, X } from 'lucide-react'
import client from '../../api/client'

export default function DoctorQueue() {
  const [appointments, setAppointments] = useState([])

  const load = () => client.get('/appointments').then((r) => setAppointments(r.data))

  useEffect(() => { load() }, [])

  const queue = appointments.filter((a) => a.status !== 'cancelled' && a.status !== 'completed')

  const confirmAppt = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'confirmed' })
    load()
  }

  const cancelAppt = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'cancelled' })
    load()
  }

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Patient Queue</h1>
      <div className="space-y-4">
        {queue.map((a) => (
          <article
            key={a.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900">{a.patient_name || 'Patient'}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    a.status === 'confirmed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {a.status === 'confirmed' ? 'Approved' : 'Pending'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">Age: —</p>
              <p className="text-sm text-slate-500">
                {format(new Date(a.scheduled_at), 'MMMM d, yyyy')} at {format(new Date(a.scheduled_at), 'hh:mm a')}
              </p>
              <p className="text-sm text-slate-400">{a.reason || 'General consultation'}</p>
            </div>
            <div className="flex items-center gap-2">
              {a.status === 'scheduled' && (
                <>
                  <button
                    type="button"
                    onClick={() => confirmAppt(a.id)}
                    className="rounded-full border border-green-200 p-2 text-green-600 hover:bg-green-50"
                  >
                    <Check className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelAppt(a.id)}
                    className="rounded-full border border-red-200 p-2 text-red-500 hover:bg-red-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </>
              )}
              <button type="button" className="rounded-full border border-primary-200 p-2 text-primary-600 hover:bg-primary-50">
                <Eye className="h-5 w-5" />
              </button>
            </div>
          </article>
        ))}
        {queue.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">
            No patients in queue.
          </p>
        )}
      </div>
    </div>
  )
}
