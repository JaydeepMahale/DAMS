import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Calendar, ClipboardList, FileText, MessageCircle, Plus, Video } from 'lucide-react'
import client from '../../api/client'

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [routineProgress, setRoutineProgress] = useState({ done: 0, total: 0 })

  useEffect(() => {
    client.get('/appointments').then((r) => setAppointments(r.data.slice(0, 5)))
    client.get('/notifications').then((r) => setNotifications(r.data.slice(0, 5)))
    client.get('/patient/routine').then((r) => {
      const items = r.data
      setRoutineProgress({
        done: items.filter((i) => i.completed).length,
        total: items.length,
      })
    }).catch(() => {})
  }, [])

  const upcoming = appointments.filter((a) => a.status !== 'cancelled' && a.status !== 'completed')
  const videoNext = upcoming.find((a) => a.appointment_type === 'video')

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Good morning</h2>
          <p className="text-slate-500">Here is your health overview</p>
        </div>
        <Link to="/patient/book" className="btn-primary gap-2">
          <Plus className="h-4 w-4" />
          Book appointment
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex items-center gap-4">
          <div className="rounded-xl bg-primary-100 p-3">
            <Calendar className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <p className="text-2xl font-bold">{upcoming.length}</p>
            <p className="text-sm text-slate-500">Upcoming visits</p>
          </div>
        </div>
        <Link to="/patient/video" className="card flex items-center gap-4 hover:border-primary-300">
          <div className="rounded-xl bg-violet-100 p-3">
            <Video className="h-6 w-6 text-violet-600" />
          </div>
          <div>
            <p className="font-semibold">Video Call</p>
            <p className="text-sm text-slate-500">
              {videoNext ? 'Join consultation' : 'No video visits'}
            </p>
          </div>
        </Link>
        <Link to="/patient/routine" className="card flex items-center gap-4 hover:border-primary-300">
          <div className="rounded-xl bg-emerald-100 p-3">
            <ClipboardList className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <p className="font-semibold">Daily Routine</p>
            <p className="text-sm text-slate-500">
              {routineProgress.total
                ? `${routineProgress.done}/${routineProgress.total} completed`
                : 'Set your habits'}
            </p>
          </div>
        </Link>
        <Link to="/patient/chat" className="card flex items-center gap-4 hover:border-primary-200">
          <div className="rounded-xl bg-teal-100 p-3">
            <MessageCircle className="h-6 w-6 text-teal-600" />
          </div>
          <div>
            <p className="font-semibold">Messages</p>
            <p className="text-sm text-slate-500">Chat with doctor</p>
          </div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-4 font-semibold">Upcoming appointments</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming appointments.</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <div>
                    <p className="font-medium">{a.doctor_name}</p>
                    <p className="text-sm text-slate-500">{a.specialty}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium text-primary-600">
                      {format(new Date(a.scheduled_at), 'MMM d, h:mm a')}
                    </p>
                    <span className="capitalize text-slate-400">{a.appointment_type?.replace('_', ' ')}</span>
                    {a.appointment_type === 'video' && (
                      <Link
                        to={`/patient/video/${a.id}`}
                        className="mt-1 block text-xs font-medium text-violet-600 hover:underline"
                      >
                        Join video →
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Notifications</h3>
            <Link to="/patient/claims" className="text-xs text-primary-600 hover:underline">
              <FileText className="inline h-3 w-3" /> Claims
            </Link>
          </div>
          <ul className="space-y-2">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`rounded-lg px-3 py-2 text-sm ${n.is_read ? 'text-slate-500' : 'bg-primary-50 font-medium'}`}
              >
                <p>{n.title}</p>
                <p className="text-xs text-slate-400">{n.body}</p>
              </li>
            ))}
            {notifications.length === 0 && <p className="text-sm text-slate-500">No notifications yet.</p>}
          </ul>
        </div>
      </div>
    </div>
  )
}
