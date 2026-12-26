import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listDocuments, confirmClassification } from '../api/complicheckClient'

export default function ClassificationReview() {
  const { token, user } = useAuth()

  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [working, setWorking] = useState('')
  const [flash, setFlash] = useState('')

  async function fetchPending() {
    try {
      setLoading(true)
      setError('')
      const orgId = user?.organization_id || undefined
      const all = await listDocuments(token, orgId)
      setDocs(all.filter((d) => d.classification_status === 'AI_SUGGESTED_NEEDS_CONFIRMATION'))
    } catch (err) {
      setError(err.message || 'Failed to load.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchPending() }, [token])

  async function accept(doc) {
    const cl = doc.ai_classification
    setWorking(doc.document_id)
    try {
      await confirmClassification(token, doc.document_id, {
        confirmed_category: cl.suggested_category,
        confirmed_domains: cl.suggested_domains,
        confirmed_doc_type: cl.suggested_doc_type,
        accept_ai_suggestion: true,
      })
      setFlash(`${doc.title} classification confirmed.`)
      await fetchPending()
    } catch (err) {
      setError(err.message || 'Confirm failed.')
    } finally {
      setWorking('')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Classification Review</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review and confirm AI-suggested document classifications before compliance evaluation.
        </p>
      </div>

      {flash && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{flash}</p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : docs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-500">No documents pending classification review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {docs.map((doc) => {
            const cl = doc.ai_classification
            return (
              <div
                key={doc.document_id}
                className="rounded-xl border border-amber-200 bg-amber-50 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/documents/${doc.document_id}`}
                      className="font-semibold text-slate-900 hover:underline"
                    >
                      {doc.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">{doc.original_filename}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                    Needs Confirmation
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
                  <div>
                    <p className="text-xs text-amber-700">Suggested Category</p>
                    <p className="font-medium text-slate-800">{cl?.suggested_category || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-amber-700">Suggested Document Type</p>
                    <p className="font-medium text-slate-800">{cl?.suggested_doc_type || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-amber-700">Confidence</p>
                    <p className="font-medium text-slate-800">
                      {cl?.confidence ? `${(cl.confidence * 100).toFixed(0)}%` : '—'}
                      {cl?.uncertainty_flag && (
                        <span className="ml-2 text-xs text-red-600">Low confidence</span>
                      )}
                    </p>
                  </div>
                </div>

                {cl?.suggested_domains?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {cl.suggested_domains.map((d) => (
                      <span key={d} className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{d}</span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex gap-3">
                  <button
                    disabled={working === doc.document_id}
                    onClick={() => accept(doc)}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                  >
                    {working === doc.document_id ? 'Confirming…' : '✓ Accept Suggestion'}
                  </button>
                  <Link
                    to={`/documents/${doc.document_id}`}
                    className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
                  >
                    Review & Override
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
