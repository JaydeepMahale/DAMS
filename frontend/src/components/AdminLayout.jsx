import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  LayoutDashboard,
  Settings,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { HeaderLogout, SidebarLogout, SidebarUser } from './PortalLogout'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/doctors', label: 'Doctors', icon: UserCheck },
  { to: '/admin/patients', label: 'Patients', icon: Users },
  { to: '/admin/activity', label: 'Activity Log', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login?role=admin', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-primary-600">HealthCare</p>
            <p className="text-xs text-slate-500">Admin Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-primary-50 text-primary-600' : 'text-slate-600 hover:bg-slate-50'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <SidebarUser name={user?.full_name || 'Admin'} role="Admin" icon={Shield} />
          <SidebarLogout onLogout={handleLogout} />
        </div>
      </aside>

      <main className="ml-64 flex min-h-screen flex-1 flex-col bg-slate-50">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4">
          <p className="text-sm font-medium text-slate-600">Admin workspace</p>
          <HeaderLogout onLogout={handleLogout} />
        </header>
        <div className="flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
