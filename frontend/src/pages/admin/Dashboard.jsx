import { useEffect, useState } from 'react'
import {
  Activity,
  Calendar,
  UserCheck,
  Users,
} from 'lucide-react'
import client from '../../api/client'

const STAT_CARDS = [
  { key: 'total_patients', label: 'Total Patients', icon: Users, color: 'bg-blue-500', growthKey: 'patient_growth' },
  { key: 'total_doctors', label: 'Total Doctors', icon: UserCheck, color: 'bg-primary-500', growthKey: 'doctor_growth' },
  { key: 'appointments_today', label: 'Appointments Today', icon: Calendar, color: 'bg-purple-500', growthKey: 'appointment_growth' },
  { key: 'active_sessions', label: 'Active Sessions', icon: Activity, color: 'bg-orange-500', growthKey: 'session_growth' },
]

export default function AdminDashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    client.get('/admin/dashboard').then((r) => setData(r.data)).catch(() => {
      client.get('/admin/stats').then((r) =>
        setData({ stats: r.data, verification_queue: [], activity_log: [] }),
      )
    })
  }, [])

  if (!data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    )
  }

  const { stats, verification_queue, activity_log } = data

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-slate-500">System overview and management</p>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_CARDS.map(({ key, label, icon: Icon, color, growthKey }) => (
          <div
            key={key}
            className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span className="absolute right-4 top-4 text-xs font-medium text-green-600">
              {stats[growthKey] || '+0%'}
            </span>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color} text-white`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {Number(stats[key] || 0).toLocaleString()}
                </p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="border-b border-slate-100 px-6 py-4 font-semibold text-slate-900">
            Doctor Verification Queue
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="px-6 py-3 font-medium">Doctor</th>
                  <th className="px-6 py-3 font-medium">Specialty</th>
                  <th className="px-6 py-3 font-medium">License</th>
                  <th className="px-6 py-3 font-medium">Experience</th>
                </tr>
              </thead>
              <tbody>
                {(verification_queue || []).map((d) => (
                  <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{d.name}</p>
                      <p className="text-xs text-slate-400">{d.email}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{d.specialty}</td>
                    <td className="px-6 py-4 text-slate-600">{d.license}</td>
                    <td className="px-6 py-4 text-slate-600">{d.experience}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold text-slate-900">Activity Log</h2>
          <ul className="max-h-80 overflow-y-auto p-4 space-y-4">
            {(activity_log || []).map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50">
                  <Calendar className="h-4 w-4 text-primary-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-700">{item.message}</p>
                  <p className="text-xs text-slate-400">{item.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
