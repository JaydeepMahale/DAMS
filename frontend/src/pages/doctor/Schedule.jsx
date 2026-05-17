import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Calendar } from 'lucide-react'
import client from '../../api/client'

export default function DoctorSchedule() {
  const [appointments, setAppointments] = useState([])
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  useEffect(() => {
    client.get('/appointments').then((r) => setAppointments(r.data))
  }, [])

  const filtered = appointments.filter(
    (a) => format(new Date(a.scheduled_at), 'yyyy-MM-dd') === selectedDate,
  )

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">My Schedule</h1>
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
          <Calendar className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-sm outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm"
          >
            <div>
              <p className="font-semibold">{a.patient_name}</p>
              <p className="text-sm text-slate-500">{a.reason}</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-primary-600">
                {format(new Date(a.scheduled_at), 'hh:mm a')}
              </p>
              <span className="text-xs capitalize text-slate-400">{a.status}</span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-slate-500 py-12">No appointments on this date.</p>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <button type="button" className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white">
          Add Availability
        </button>
        <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
          Block Time
        </button>
      </div>
    </div>
  )
}
