import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listDocuments, deleteDocument } from '../api/complicheckClient'

const STATUS_STYLES = {
  COMPLETED: 'bg-green-100 text-green-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  UPLOADED: 'bg-slate-100 text-slate-600',
}

const EVAL_STYLES = {
  COMPLETED: 'bg-green-100 text-green-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  NOT_STARTED: 'bg-slate-100 text-slate-500',
}

function Badge({ value, styleMap }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        styleMap[value] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {value}
    </span>
  )
}

export default function Documents() {
  const { token, user } = useAuth()

  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function fetchDocs() {
    try {
      setLoading(true)
      setError('')
      const orgId = user?.organization_id || undefined
      const data = await listDocuments(token, orgId)
      setDocs(data)
    } catch (err) {
      setError(err.message || 'Failed to load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocs()
  }, [token])

  async function handleDelete(documentId) {
    setDeleting(true)
    try {
      await deleteDocument(token, documentId)
      setDocs((prev) => prev.filter((d) => d.document_id !== documentId))
      setConfirmDelete(null)
    } catch (err) {
      setError(err.message || 'Delete failed.')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = filterStatus
    ? docs.filter((d) => d.processing_status === filterStatus)
    : docs

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Document Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            {docs.length} document{docs.length !== 1 ? 's' : ''} in your workspace
          </p>
        </div>
        <Link
          to="/upload"
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Upload Document
        </Link>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2">
        {['', 'UPLOADED', 'PROCESSING', 'COMPLETED', 'FAILED'].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filterStatus === s
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {s || 'All'} {s && `(${docs.filter((d) => d.processing_status === s).length})`}
          </button>
        ))}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading documents…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-500">No documents found.</p>
          <p className="mt-2 text-sm">
            <Link to="/upload" className="text-blue-600 hover:underline">
              Upload your first document
            </Link>
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Domain</th>
                <th className="px-5 py-3">Processing</th>
                <th className="px-5 py-3">Evaluation</th>
                <th className="px-5 py-3">Size</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((doc) => (
                <tr key={doc.document_id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900 truncate max-w-xs" title={doc.title}>
                      {doc.title}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{doc.original_filename}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                      {doc.upload_mode}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {doc.primary_domain_code || '—'}
                  </td>
                  <td className="px-5 py-3">
                    <Badge value={doc.processing_status} styleMap={STATUS_STYLES} />
                  </td>
                  <td className="px-5 py-3">
                    <Badge value={doc.evaluation_status} styleMap={EVAL_STYLES} />
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">
                    {formatBytes(doc.file_size_bytes)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <Link
                        to={`/documents/${doc.document_id}`}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => setConfirmDelete(doc)}
                        className="text-xs font-medium text-red-500 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="font-semibold text-slate-900">Delete Document?</h3>
            <p className="mt-2 text-sm text-slate-600">
              This will soft-delete{' '}
              <strong>{confirmDelete.title || confirmDelete.original_filename}</strong>. It cannot
              be undone from the UI.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => handleDelete(confirmDelete.document_id)}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
