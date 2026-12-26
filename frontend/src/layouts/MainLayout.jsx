
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/layout/Sidebar'

export default function MainLayout({ children }) {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-8">
          <h2 className="font-semibold text-slate-800">
            Compliance Workspace
          </h2>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">
              {user?.full_name || user?.email || 'User'}
            </span>

            <button
              onClick={logout}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="p-8">{children}</div>
      </main>
    </div>
  )
}
