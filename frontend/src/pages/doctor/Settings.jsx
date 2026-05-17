import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import client from '../../api/client'

export default function DoctorSettings() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    client.get('/doctor/me').then((r) => setProfile(r.data))
  }, [])

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Settings</h1>
      <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <label className="text-sm font-medium text-slate-500">Full name</label>
          <p className="text-slate-900">{profile?.full_name || user?.full_name}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-500">Email</label>
          <p className="text-slate-900">{profile?.email || user?.email}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-500">Specialty</label>
          <p className="text-slate-900">{profile?.specialty}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-500">Hospital</label>
          <p className="text-slate-900">{profile?.hospital}</p>
        </div>
      </div>
    </div>
  )
}
