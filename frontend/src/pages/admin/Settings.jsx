import { useAuth } from '../../context/AuthContext'

export default function AdminSettings() {
  const { user } = useAuth()

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Settings</h1>
      <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <label className="text-sm font-medium text-slate-500">Administrator</label>
          <p className="text-slate-900">{user?.full_name}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-500">Email</label>
          <p className="text-slate-900">{user?.email}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-500">Role</label>
          <p className="capitalize text-slate-900">{user?.role}</p>
        </div>
      </div>
    </div>
  )
}
