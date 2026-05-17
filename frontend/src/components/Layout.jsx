import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell,
  Calendar,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Shield,
  Stethoscope,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV = {
  patient: [
    { to: '/patient', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/patient/appointments', label: 'Appointments', icon: Calendar },
    { to: '/patient/book', label: 'Book', icon: Stethoscope },
    { to: '/patient/chat', label: 'Chat', icon: MessageCircle },
    { to: '/patient/claims', label: 'Claims', icon: FileText },
  ],
  doctor: [
    { to: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/doctor/appointments', label: 'Schedule', icon: Calendar },
    { to: '/doctor/chat', label: 'Messages', icon: MessageCircle },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/regulatory', label: 'Regulatory', icon: Shield },
  ],
}

const ROLE_LABELS = { patient: 'Patient', doctor: 'Doctor', admin: 'Admin' }

export default function Layout({ role }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = NAV[role] || []

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-slate-900">HealthCare Portal</p>
            <p className="text-xs text-slate-500">{ROLE_LABELS[role]} portal</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === `/patient` || to === `/doctor` || to === `/admin`}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.full_name}</p>
              <p className="truncate text-xs capitalize text-slate-500">{user?.role} · {user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>
      <main className="ml-64 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Healthcare Appointment Management</h1>
            <p className="text-xs text-slate-500 capitalize">{ROLE_LABELS[role]} workspace</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
