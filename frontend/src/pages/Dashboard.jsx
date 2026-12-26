import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getHealth,
  listOrganizations,
  getOrganizationDashboard,
} from '../api/complicheckClient'

function StatCard({ label, value, color = 'text-slate-900' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    COMPLETED: 'bg-green-100 text-green-700',
    PROCESSING: 'bg-blue-100 text-blue-700',
    FAILED: 'bg-red-100 text-red-700',
    UPLOADED: 'bg-slate-100 text-slate-600',
  }
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        map[status] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  )
}

export default function Dashboard() {
  const { token, user } = useAuth()

  const [backend, setBackend] = useState({ status: 'loading', data: null })
  const [orgData, setOrgData] = useState(null)
  const [loadingOrg, setLoadingOrg] = useState(true)

  useEffect(() => {
    getHealth()
      .then((data) => setBackend({ status: 'healthy', data }))
      .catch(() => setBackend({ status: 'error', data: null }))
  }, [])

  useEffect(() => {
    if (!token) return
    async function loadDashboard() {
      try {
        setLoadingOrg(true)
        // Determine which org to show
        let orgId = user?.organization_id
        if (!orgId) {
          const orgs = await listOrganizations(token)
          if (orgs.length > 0) orgId = orgs[0].org_id
        }
        if (!orgId) {
          setLoadingOrg(false)
          return
        }
        const dash = await getOrganizationDashboard(token, orgId)
        setOrgData(dash)
      } catch (err) {
        console.error('Dashboard load error:', err)
      } finally {
        setLoadingOrg(false)
      }
    }
    loadDashboard()
  }, [token, user])

  const findings = orgData?.evaluation_findings_summary || {}
  const totalFindings = Object.values(findings).reduce((s, v) => s + v, 0)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back, {user?.full_name || user?.email}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              backend.status === 'healthy' ? 'bg-green-500' : backend.status === 'loading' ? 'bg-yellow-400' : 'bg-red-500'
            }`}
          />
          <span className="text-sm font-medium text-slate-600">
            {backend.status === 'healthy'
              ? 'Backend connected'
              : backend.status === 'loading'
              ? 'Connecting…'
              : 'Backend unreachable'}
          </span>
        </div>
      </div>

      {/* Key metrics */}
      {loadingOrg ? (
        <p className="text-sm text-slate-400">Loading workspace data…</p>
      ) : orgData ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Documents" value={orgData.documents_total} />
            <StatCard label="Processed" value={orgData.documents_processed} color="text-green-700" />
            <StatCard label="Pending Classification" value={orgData.documents_pending_classification_review} color="text-amber-600" />
            <StatCard label="Processing Failures" value={orgData.documents_failed} color="text-red-600" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Compliant" value={findings.COMPLIANT ?? 0} color="text-green-700" />
            <StatCard label="Non-Compliant" value={findings.NON_COMPLIANT ?? 0} color="text-red-700" />
            <StatCard label="Needs Review" value={findings.NEEDS_REVIEW ?? 0} color="text-amber-600" />
            <StatCard label="Insufficient Evidence" value={findings.INSUFFICIENT_EVIDENCE ?? 0} color="text-slate-500" />
          </div>

          {/* Organization info */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-800">{orgData.organization.name}</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {orgData.organization.industry_category}
                  {orgData.organization.subcategory
                    ? ` · ${orgData.organization.subcategory}`
                    : ''}
                  {' · '}
                  <span className="font-mono text-xs">{orgData.organization.org_id}</span>
                </p>
              </div>
              <Link
                to="/documents"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Manage Documents
              </Link>
            </div>
          </div>

          {/* Recent uploads */}
          {orgData.recent_uploads?.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="font-semibold text-slate-800">Recent Uploads</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {orgData.recent_uploads.map((doc) => (
                  <div
                    key={doc.document_id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {doc.title || doc.original_filename}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {doc.upload_mode}
                        {doc.primary_domain_code ? ` · ${doc.primary_domain_code}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.processing_status} />
                      <Link
                        to={`/documents/${doc.document_id}`}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-500">No organization found.</p>
          <p className="mt-1 text-sm text-slate-400">
            <Link to="/organizations" className="text-blue-600 hover:underline">
              Register an organization
            </Link>{' '}
            to get started.
          </p>
        </div>
      )}

      {/* Backend info panel */}
      {backend.data && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 font-semibold text-slate-800">System Status</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm text-slate-600">
            {[
              ['Service', backend.data.service],
              ['Version', backend.data.version],
              ['Database', backend.data.database_backend],
              ['Vector DB', backend.data.vector_db],
              ['AI Adapter', backend.data.ai_adapter],
              ['Rules Dataset', backend.data.rules_dataset_present ? 'Present' : 'Missing'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">{k}</span>
                <span className="font-medium text-slate-800">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
