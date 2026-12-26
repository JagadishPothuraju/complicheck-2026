import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { label: 'Dashboard', path: '/dashboard', icon: '▦' },
  { label: 'Organizations', path: '/organizations', icon: '▣' },
  { label: 'Categories & Domains', path: '/categories', icon: '◈' },
  { label: 'Documents', path: '/documents', icon: '▤' },
  { label: 'Upload Document', path: '/upload', icon: '↑' },
  { label: 'Classification Review', path: '/classification', icon: '✓' },
  { label: 'Processing Status', path: '/processing', icon: '◷' },
  { label: 'Compliance Results', path: '/results', icon: '◉' },
  { label: 'Knowledge Base', path: '/knowledge-base', icon: '⌗' },
]

export default function Sidebar() {
  const { user } = useAuth()

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-slate-950 p-5 text-white">
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-tight text-white">CompliCheck</h1>
        <p className="mt-0.5 text-xs text-slate-400">Regulatory Compliance Platform</p>
      </div>

      <nav className="space-y-1">
        {NAV.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <span className="shrink-0 text-base">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-slate-800 pt-4">
        <p className="text-xs font-medium text-slate-300">
          {user?.full_name || user?.email || 'User'}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 capitalize">{user?.role || 'org_user'}</p>
      </div>
    </aside>
  )
}
