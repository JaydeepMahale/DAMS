import { LogOut } from 'lucide-react'

export function SidebarLogout({ onLogout }) {
  return (
    <button
      type="button"
      onClick={onLogout}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-red-500 shadow-sm transition hover:border-red-200 hover:bg-red-50"
    >
      <LogOut className="h-4 w-4" />
      Logout
    </button>
  )
}

export function HeaderLogout({ onLogout }) {
  return (
    <button
      type="button"
      onClick={onLogout}
      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50"
    >
      <LogOut className="h-4 w-4" />
      Logout
    </button>
  )
}

export function SidebarUser({ name, role, icon: Icon }) {
  return (
    <div className="mb-3 flex items-center gap-3 px-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
        {Icon ? (
          <Icon className="h-5 w-5 text-slate-500" />
        ) : (
          <span className="text-sm font-semibold text-primary-600">{name?.charAt(0) || 'U'}</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">{name}</p>
        <p className="text-xs text-slate-500">{role}</p>
      </div>
    </div>
  )
}
