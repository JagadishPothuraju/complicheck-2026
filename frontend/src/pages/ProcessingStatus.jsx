import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listDocuments, getDocumentStatus } from '../api/complicheckClient'

const POLL_INTERVAL_MS = 5000

function StatusPill({ value, map }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${map[value] || 'bg-slate-100 text-slate-600'}`}>
      {value}
    </span>
  )
}

const PROC_STYLES = {
  COMPLETED: 'bg-green-100 text-green-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  UPLOADED: 'bg-yellow-100 text-yellow-700',
}

const EVAL_STYLES = {
  COMPLETED: 'bg-green-100 text-green-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  NOT_STARTED: 'bg-slate-100 text-slate-500',
}

export default function ProcessingStatus() {
  const { token, user } = useAuth()

  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [polling, setPolling] = useState(false)
  const [error, setError] = useState('')

  const inProgress = docs.filter(
    (d) => d.processing_status === 'PROCESSING' || d.evaluation_status === 'RUNNING'
  )

  const fetchAll = useCallback(async () => {
    try {
      const orgId = user?.organization_id || undefined
      const all = await listDocuments(token, orgId)
      setDocs(all)
    } catch (err) {
      setError(err.message || 'Failed to load.')
    } finally {
      setLoading(false)
    }
  }, [token, user])

  // Poll statuses for in-progress docs
  const pollStatuses = useCallback(async () => {
    if (inProgress.length === 0) return
    setPolling(true)
    try {
      const updates = await Promise.allSettled(
        inProgress.map((d) => getDocumentStatus(token, d.document_id))
      )
      setDocs((prev) =>
        prev.map((doc) => {
          const idx = inProgress.findIndex((d) => d.document_id === doc.document_id)
          if (idx === -1) return doc
          const res = updates[idx]
          if (res.status === 'fulfilled') {
            return { ...doc, ...res.value }
          }
          return doc
        })
      )
    } catch {
      // silent
    } finally {
      setPolling(false)
    }
  }, [token, inProgress])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  useEffect(() => {
    if (inProgress.length === 0) return
    const id = setInterval(pollStatuses, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [pollStatuses])

  const recent = [...docs]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 30)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Processing Status</h1>
          <p className="mt-1 text-sm text-slate-500">
            Live pipeline status for all uploaded documents.
            {inProgress.length > 0 && (
              <span className="ml-2 font-medium text-blue-600">
                {inProgress.length} in progress — auto-refreshing
                {polling && ' ◷'}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={fetchAll}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ↺ Refresh
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total', count: docs.length, color: 'text-slate-900' },
          { label: 'Processing', count: docs.filter((d) => d.processing_status === 'PROCESSING').length, color: 'text-blue-700' },
          { label: 'Completed', count: docs.filter((d) => d.processing_status === 'COMPLETED').length, color: 'text-green-700' },
          { label: 'Failed', count: docs.filter((d) => d.processing_status === 'FAILED').length, color: 'text-red-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold ${s.color}`}>{s.count}</p>
          </div>
        ))}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : recent.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-500">No documents yet.</p>
          <Link to="/upload" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
            Upload a document
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Sections</th>
                <th className="px-5 py-3">Processing</th>
                <th className="px-5 py-3">Classification</th>
                <th className="px-5 py-3">Evaluation</th>
                <th className="px-5 py-3">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recent.map((doc) => (
                <tr
                  key={doc.document_id}
                  className={`${
                    doc.processing_status === 'PROCESSING' || doc.evaluation_status === 'RUNNING'
                      ? 'bg-blue-50/40'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900 truncate max-w-xs">{doc.title}</p>
                    <p className="text-xs text-slate-400">{doc.document_id}</p>
                    {doc.processing_error && (
                      <p className="mt-0.5 text-xs text-red-600 truncate max-w-xs">{doc.processing_error}</p>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs">{doc.upload_mode}</td>
                  <td className="px-5 py-3 text-xs">{doc.section_count}</td>
                  <td className="px-5 py-3">
                    <StatusPill value={doc.processing_status} map={PROC_STYLES} />
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      doc.classification_status === 'CONFIRMED' ? 'bg-green-100 text-green-700'
                        : doc.classification_status === 'AI_SUGGESTED_NEEDS_CONFIRMATION' ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {doc.classification_status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill value={doc.evaluation_status} map={EVAL_STYLES} />
                  </td>
                  <td className="px-5 py-3">
                    <Link
                      to={`/documents/${doc.document_id}`}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
