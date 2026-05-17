import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Shield, Stethoscope, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ROLE_TABS = [
  { id: 'patient', label: 'Patient', icon: User },
  { id: 'doctor', label: 'Doctor', icon: Stethoscope },
  { id: 'admin', label: 'Admin', icon: Shield },
]

const ROLE_CONFIG = {
  patient: {
    title: 'Patient Login',
    subtitle: 'Book appointments and manage your health records',
    button: 'Login as Patient',
    emailPlaceholder: 'patient@example.com',
    path: '/patient',
  },
  doctor: {
    title: 'Doctor Login',
    subtitle: 'Manage appointments and patient care',
    button: 'Login as Doctor',
    emailPlaceholder: 'doctor@example.com',
    path: '/doctor',
  },
  admin: {
    title: 'Admin Login',
    subtitle: 'System administration and oversight',
    button: 'Login as Admin',
    emailPlaceholder: 'admin@example.com',
    path: '/admin',
  },
}

export default function Login() {
  const { login, logout, user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const roleFromUrl = searchParams.get('role')
  const initialRole = ROLE_CONFIG[roleFromUrl] ? roleFromUrl : 'patient'

  const [activeRole, setActiveRole] = useState(initialRole)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const config = ROLE_CONFIG[activeRole]

  useEffect(() => {
    const roleParam = searchParams.get('role')
    if (roleParam && ROLE_CONFIG[roleParam]) {
      setActiveRole(roleParam)
      setError('')
    }
  }, [searchParams])

  useEffect(() => {
    if (user && user.role === activeRole) {
      navigate(ROLE_CONFIG[user.role].path, { replace: true })
    }
  }, [user, activeRole, navigate])

  const switchRole = (roleId) => {
    if (user && user.role !== roleId) {
      logout()
    }
    setActiveRole(roleId)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedIn = await login(email, password, activeRole)
      navigate(ROLE_CONFIG[loggedIn.role]?.path || '/patient', { replace: true })
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : 'Cannot reach server. Start the backend with .\\start-backend.ps1 then try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-health-cream px-4 py-10">
      <header className="mb-8 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <Stethoscope className="h-9 w-9 text-primary-500" strokeWidth={2} />
          <h1 className="text-3xl font-bold tracking-tight text-primary-500">HealthCare Portal</h1>
        </div>
        <p className="text-sm text-slate-500">Doctor Appointment Management System</p>
      </header>

      <div className="w-full max-w-md">
        <div className="flex rounded-t-xl bg-slate-200/90 p-1">
          {ROLE_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchRole(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                activeRole === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-b-xl border border-slate-200 bg-white px-8 py-8 shadow-card"
        >
          <h2 className="text-xl font-bold text-slate-900">{config.title}</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">{config.subtitle}</p>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="w-full rounded-lg bg-slate-100 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary-500/30"
                placeholder={config.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="w-full rounded-lg bg-slate-100 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary-500/30"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-primary-500 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : config.button}
          </button>

          <p className="mt-5 text-center text-xs text-slate-400">
            Demo: Use any email and password to login
          </p>

          <p className="mt-3 text-center text-sm text-slate-500">
            New user?{' '}
            <Link to="/register" className="font-medium text-primary-600 hover:underline">
              Create account
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
