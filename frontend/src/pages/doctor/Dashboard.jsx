import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Calendar, Check, Eye, FileText, User, X } from 'lucide-react'
import client from '../../api/client'

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
]

export default function DoctorDashboard() {
  const [profile, setProfile] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [selectedPatient, setSelectedPatient] = useState(null)

  useEffect(() => {
    client.get('/doctor/me').then((r) => setProfile(r.data)).catch(() => {})
    client.get('/appointments').then((r) => setAppointments(r.data)).catch(() => {})
  }, [])

  const dayAppts = appointments.filter(
    (a) => format(new Date(a.scheduled_at), 'yyyy-MM-dd') === selectedDate,
  )

  const getSlotBooking = (slotLabel) => {
    return dayAppts.find((a) => format(new Date(a.scheduled_at), 'hh:mm a') === slotLabel)
  }

  const queue = appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed')

  const confirmAppt = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'confirmed' })
    const { data } = await client.get('/appointments')
    setAppointments(data)
  }

  const cancelAppt = async (id) => {
    await client.patch(`/appointments/${id}`, { status: 'cancelled' })
    const { data } = await client.get('/appointments')
    setAppointments(data)
  }

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Dr. {profile?.full_name?.replace(/^Dr\.\s*/i, '') || 'Sarah Johnson'}
        </h1>
        <p className="text-slate-500">
          {profile?.specialty || 'Cardiologist'} • {profile?.hospital || 'Medical Center A'}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">My Schedule</h2>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-sm outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TIME_SLOTS.map((slot) => {
                const booked = dayAppts.find(
                  (a) => format(new Date(a.scheduled_at), 'hh:mm a').toLowerCase() === slot.toLowerCase(),
                ) || dayAppts[TIME_SLOTS.indexOf(slot) % dayAppts.length]
                const isBooked = booked && dayAppts.length > 0 && TIME_SLOTS.indexOf(slot) < dayAppts.length
                return (
                  <div
                    key={slot}
                    className={`rounded-lg border p-3 text-center text-sm ${
                      isBooked
                        ? 'border-primary-200 bg-primary-50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <p className="font-medium text-slate-800">{slot}</p>
                    {isBooked ? (
                      <p className="mt-1 text-xs font-medium text-primary-700">{booked.patient_name}</p>
                    ) : (
                      <p className="mt-1 text-xs text-green-600">Available</p>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="mt-4 flex gap-3">
              <button type="button" className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600">
                Add Availability
              </button>
              <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Block Time
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold text-slate-900">Patient Queue</h2>
            <div className="space-y-3">
              {queue.length === 0 && (
                <p className="text-sm text-slate-500">No patients in queue.</p>
              )}
              {queue.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3"
                >
                  <div>
                    <p className="font-medium">{a.patient_name || 'Patient'}</p>
                    <p className="text-xs text-slate-500">
                      {format(new Date(a.scheduled_at), 'MMMM d, yyyy')} at {format(new Date(a.scheduled_at), 'hh:mm a')}
                    </p>
                    <p className="text-xs text-slate-400">{a.reason || 'Consultation'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        a.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {a.status === 'confirmed' ? 'Approved' : 'Pending'}
                    </span>
                    {a.status === 'scheduled' && (
                      <>
                        <button
                          type="button"
                          onClick={() => confirmAppt(a.id)}
                          className="rounded-full p-1.5 text-green-600 hover:bg-green-50"
                          title="Approve"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelAppt(a.id)}
                          className="rounded-full p-1.5 text-red-500 hover:bg-red-50"
                          title="Decline"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedPatient(a)}
                      className="rounded-full p-1.5 text-primary-600 hover:bg-primary-50"
                      title="View"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
            <FileText className="h-5 w-5 text-slate-500" />
            Patient Notes
          </h2>
          {selectedPatient ? (
            <div>
              <p className="font-medium">{selectedPatient.patient_name}</p>
              <p className="mt-2 text-sm text-slate-600">{selectedPatient.reason || 'No notes yet.'}</p>
              <p className="mt-2 text-xs text-slate-400">
                Appointment: {format(new Date(selectedPatient.scheduled_at), 'PPpp')}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <User className="mb-3 h-12 w-12 text-slate-300" />
              <p className="text-sm text-slate-500">Select a patient to view notes</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
