import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  listDocuments,
  getDocumentDetail,
  exportEvaluationReport,
} from '../api/complicheckClient'

const FINDING_STYLES = {
  COMPLIANT: 'bg-green-100 text-green-700',
  NON_COMPLIANT: 'bg-red-100 text-red-700',
  NEEDS_REVIEW: 'bg-amber-100 text-amber-700',
  INSUFFICIENT_EVIDENCE: 'bg-slate-100 text-slate-500',
}

export default function ComplianceResults() {
  const { token, user } = useAuth()

  const [allFindings, setAllFindings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDomain, setFilterDomain] = useState('')

  useEffect(() => {
    async function loadAll() {
      try {
        setLoading(true)
        setError('')
        const orgId = user?.organization_id || undefined
        const docs = await listDocuments(token, orgId)
        const evaluated = docs.filter((d) => d.evaluation_status === 'COMPLETED')

        // Load evaluation details in parallel (capped at 10 to avoid overload)
        const batch = evaluated.slice(0, 10)
        const details = await Promise.allSettled(
          batch.map((d) => getDocumentDetail(token, d.document_id))
        )

        const combined = []
        for (let i = 0; i < batch.length; i++) {
          const res = details[i]
          if (res.status === 'fulfilled') {
            const docDetail = res.value
            for (const finding of docDetail.findings || []) {
              combined.push({ ...finding, doc_title: docDetail.title, document_id: docDetail.document_id })
            }
          }
        }
        setAllFindings(combined)
      } catch (err) {
        setError(err.message || 'Failed to load compliance results.')
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [token])

  const domains = [...new Set(allFindings.map((f) => f.rule_id.split('-')[0]))]
  const statuses = ['COMPLIANT', 'NON_COMPLIANT', 'NEEDS_REVIEW', 'INSUFFICIENT_EVIDENCE']

  const filtered = allFindings.filter((f) => {
    if (filterStatus && f.compliance_status !== filterStatus) return false
    if (filterDomain && !f.rule_id.startsWith(filterDomain)) return false
    return true
  })

  const summary = {}
  for (const s of statuses) {
    summary[s] = allFindings.filter((f) => f.compliance_status === s).length
  }

  async function handleExportAll(fmt) {
    // Export the first evaluated document as a demonstration
    const orgId = user?.organization_id || undefined
    const docs = await listDocuments(token, orgId)
    const evaluated = docs.filter((d) => d.evaluation_status === 'COMPLETED')
    if (!evaluated.length) return
    for (const doc of evaluated.slice(0, 1)) {
      const blob = await exportEvaluationReport(token, doc.document_id, fmt)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${doc.document_id}_evaluation.${fmt}`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Compliance Results</h1>
          <p className="mt-1 text-sm text-slate-500">
            All paragraph-level compliance findings across your organization's documents.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleExportAll('csv')}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExportAll('json')}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Export JSON
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(filterStatus === s ? '' : s)}
            className={`rounded-xl border p-5 text-left shadow-sm transition-all ${
              filterStatus === s
                ? 'border-blue-400 ring-2 ring-blue-200'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <p className="text-xs text-slate-500">{s.replace(/_/g, ' ')}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{summary[s] || 0}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {domains.length > 0 && (
          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        )}

        {(filterStatus || filterDomain) && (
          <button
            onClick={() => { setFilterStatus(''); setFilterDomain('') }}
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-400">Loading compliance findings…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-500">No compliance findings yet.</p>
          <p className="mt-1 text-sm text-slate-400">
            Upload and evaluate documents to see results here.
          </p>
          <Link to="/upload" className="mt-3 inline-block text-sm text-blue-600 hover:underline">
            Upload a document →
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-400">
            Showing {filtered.length} of {allFindings.length} findings
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Rule</th>
                <th className="px-5 py-3">Kind</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Conf.</th>
                <th className="px-5 py-3">Evidence Quote</th>
                <th className="px-5 py-3">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((f) => (
                <tr key={f.evaluation_id} className="hover:bg-slate-50 align-top">
                  <td className="px-5 py-3">
                    <Link to={`/documents/${f.document_id}`} className="font-medium text-blue-600 hover:underline truncate max-w-xs block">
                      {f.doc_title || f.document_id}
                    </Link>
                    <p className="text-xs text-slate-400">Page {f.page_number}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{f.rule_id}</td>
                  <td className="px-5 py-3">
                    {f.finding_kind ? (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                        {f.finding_kind.replace(/_/g, ' ')}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${FINDING_STYLES[f.compliance_status] || 'bg-slate-100 text-slate-600'}`}>
                      {f.compliance_status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">{((f.confidence || 0) * 100).toFixed(0)}%</td>
                  <td className="px-5 py-3 text-xs text-slate-500 max-w-xs">
                    {f.evidence_quote ? (
                      <div>
                        <span className="italic line-clamp-2">"{f.evidence_quote}"</span>
                        {f.quote_verified && <span className="text-green-600 ml-1">✓</span>}
                      </div>
                    ) : '—'}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-700 max-w-sm">
                    <p className="line-clamp-2">{f.explanation}</p>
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
