import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getDocumentDetail,
  classifyDocument,
  confirmClassification,
  orchestrateDocument,
  evaluateDocument,
  reprocessDocument,
  exportEvaluationReport,
  traceEvaluationFinding,
  API_BASE_URL,
} from '../api/complicheckClient'

const PROCESSING_BADGE = {
  COMPLETED: 'bg-green-100 text-green-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  UPLOADED: 'bg-slate-100 text-slate-600',
}

const EVAL_BADGE = {
  COMPLETED: 'bg-green-100 text-green-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  NOT_STARTED: 'bg-slate-100 text-slate-500',
}

const FINDING_BADGE = {
  COMPLIANT: 'bg-green-100 text-green-700',
  NON_COMPLIANT: 'bg-red-100 text-red-700',
  NEEDS_REVIEW: 'bg-amber-100 text-amber-700',
  INSUFFICIENT_EVIDENCE: 'bg-slate-100 text-slate-500',
}

function Badge({ value, styleMap }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${styleMap[value] || 'bg-slate-100 text-slate-600'}`}>
      {value}
    </span>
  )
}

export default function DocumentDetail() {
  const { documentId } = useParams()
  const { token, user } = useAuth()
  const navigate = useNavigate()

  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [working, setWorking] = useState('')

  async function loadDoc() {
    try {
      setLoading(true)
      setError('')
      const data = await getDocumentDetail(token, documentId)
      setDoc(data)
    } catch (err) {
      setError(err.message || 'Failed to load document.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadDoc() }, [documentId])

  async function runAction(label, fn) {
    setWorking(label)
    setError('')
    try {
      await fn()
      await loadDoc()
    } catch (err) {
      setError(err.message || `${label} failed.`)
    } finally {
      setWorking('')
    }
  }

  async function handleExport(fmt) {
    try {
      const blob = await exportEvaluationReport(token, documentId, fmt)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${documentId}_evaluation.${fmt}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'Export failed.')
    }
  }

  if (loading) return <p className="text-sm text-slate-400">Loading document…</p>
  if (error && !doc) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!doc) return null

  const evaluation = doc.evaluation_status === 'COMPLETED' ? doc : null
  const findings = doc.evaluation_status === 'COMPLETED'
    ? (doc.findings || [])
    : []

  const summary = {
    COMPLIANT: findings.filter((f) => f.compliance_status === 'COMPLIANT').length,
    NON_COMPLIANT: findings.filter((f) => f.compliance_status === 'NON_COMPLIANT').length,
    NEEDS_REVIEW: findings.filter((f) => f.compliance_status === 'NEEDS_REVIEW').length,
    INSUFFICIENT_EVIDENCE: findings.filter((f) => f.compliance_status === 'INSUFFICIENT_EVIDENCE').length,
  }

  const isReviewer = user?.role === 'reviewer' || user?.role === 'admin'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link to="/documents" className="hover:underline">Documents</Link>
        <span>/</span>
        <span className="text-slate-800 font-medium truncate">{doc.title}</span>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{doc.title}</h1>
            <p className="mt-0.5 text-sm text-slate-500">{doc.original_filename}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge value={doc.processing_status} styleMap={PROCESSING_BADGE} />
              <Badge value={doc.evaluation_status} styleMap={EVAL_BADGE} />
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{doc.upload_mode}</span>
              {doc.primary_domain_code && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">{doc.primary_domain_code}</span>
              )}
            </div>
          </div>
          {/* Download button */}
          <a
            href={`${API_BASE_URL}/api/v1/documents/${encodeURIComponent(documentId)}/download?disposition=attachment`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ↓ Download
          </a>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-sm text-slate-600">
          <div><span className="text-slate-400">ID:</span> <span className="font-mono text-xs">{doc.document_id}</span></div>
          <div><span className="text-slate-400">Organization:</span> {doc.organization_id}</div>
          <div><span className="text-slate-400">Category:</span> {doc.industry_category}</div>
          <div><span className="text-slate-400">Owner:</span> {doc.owner || '—'}</div>
          <div><span className="text-slate-400">Effective:</span> {doc.effective_date || '—'}</div>
          <div><span className="text-slate-400">Version:</span> {doc.version}</div>
          <div><span className="text-slate-400">Sections:</span> {doc.section_count}</div>
          <div><span className="text-slate-400">Classification:</span> {doc.classification_status}</div>
          <div><span className="text-slate-400">Uploaded:</span> {new Date(doc.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {doc.processing_status === 'FAILED' || doc.processing_status === 'UPLOADED' ? (
          <button
            disabled={!!working}
            onClick={() => runAction('Reprocess', () => reprocessDocument(token, documentId))}
            className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {working === 'Reprocess' ? 'Reprocessing…' : '↺ Reprocess'}
          </button>
        ) : null}

        {doc.processing_status === 'COMPLETED' && doc.classification_status !== 'CONFIRMED' && (
          <button
            disabled={!!working}
            onClick={() => runAction('Classify', () => classifyDocument(token, documentId))}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {working === 'Classify' ? 'Classifying…' : '◈ Run AI Classification'}
          </button>
        )}

        {doc.processing_status === 'COMPLETED' && doc.evaluation_status !== 'RUNNING' && (
          <button
            disabled={!!working}
            onClick={() =>
              runAction('Evaluate', () =>
                evaluateDocument(token, documentId, { top_k_rules: 5, async_mode: false })
              )
            }
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {working === 'Evaluate' ? 'Evaluating…' : '◉ Run Compliance Evaluation'}
          </button>
        )}

        {doc.processing_status === 'COMPLETED' && (
          <button
            disabled={!!working}
            onClick={() =>
              runAction('Orchestrate', () => orchestrateDocument(token, documentId))
            }
            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {working === 'Orchestrate' ? 'Running…' : '▶ Full Pipeline'}
          </button>
        )}

        {doc.evaluation_status === 'COMPLETED' && (
          <>
            <button
              onClick={() => handleExport('csv')}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Export CSV
            </button>
            <button
              onClick={() => handleExport('json')}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Export JSON
            </button>
          </>
        )}
      </div>

      {/* AI Classification suggestion */}
      {doc.classification_status === 'AI_SUGGESTED_NEEDS_CONFIRMATION' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h3 className="font-semibold text-amber-800">AI Classification Suggestion — Needs Confirmation</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3 text-sm">
            <div><span className="text-amber-700">Category:</span> {doc.ai_classification?.suggested_category}</div>
            <div><span className="text-amber-700">Doc Type:</span> {doc.ai_classification?.suggested_doc_type}</div>
            <div><span className="text-amber-700">Confidence:</span> {((doc.ai_classification?.confidence || 0) * 100).toFixed(0)}%</div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {doc.ai_classification?.suggested_domains?.map((d) => (
              <span key={d} className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{d}</span>
            ))}
          </div>
          <button
            disabled={!!working}
            onClick={() =>
              runAction('Confirm', () =>
                confirmClassification(token, documentId, {
                  confirmed_category: doc.ai_classification.suggested_category,
                  confirmed_domains: doc.ai_classification.suggested_domains,
                  confirmed_doc_type: doc.ai_classification.suggested_doc_type,
                  accept_ai_suggestion: true,
                })
              )
            }
            className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {working === 'Confirm' ? 'Confirming…' : '✓ Accept Classification'}
          </button>
        </div>
      )}

      {/* Evaluation summary */}
      {doc.evaluation_status === 'COMPLETED' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-800">Compliance Evaluation Summary</h2>
          <div className="grid gap-4 sm:grid-cols-4">
            {Object.entries(FINDING_BADGE).map(([status, style]) => (
              <div key={status} className={`rounded-xl p-4 ${status === 'COMPLIANT' ? 'bg-green-50' : status === 'NON_COMPLIANT' ? 'bg-red-50' : status === 'NEEDS_REVIEW' ? 'bg-amber-50' : 'bg-slate-50'}`}>
                <p className="text-xs font-medium text-slate-500">{status.replace(/_/g, ' ')}</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">{summary[status]}</p>
              </div>
            ))}
          </div>
          {(doc.missing_document_count > 0 || doc.missing_information_count > 0) && (
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              {doc.missing_document_count > 0 && (
                <div className="rounded-lg bg-red-50 px-4 py-2">
                  <span className="text-red-700 font-medium">{doc.missing_document_count}</span>
                  <span className="ml-1 text-red-600">missing document(s)</span>
                </div>
              )}
              {doc.missing_information_count > 0 && (
                <div className="rounded-lg bg-amber-50 px-4 py-2">
                  <span className="text-amber-700 font-medium">{doc.missing_information_count}</span>
                  <span className="ml-1 text-amber-600">missing information item(s)</span>
                </div>
              )}
            </div>
          )}
          {doc.applicability_confirmed === false && (
            <p className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
              ℹ️ Applicability not confirmed — findings reflect document content only, not confirmed regulatory obligations.
            </p>
          )}
        </div>
      )}

      {/* Findings list */}
      {findings.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Findings ({findings.length})</h2>
            {doc.document_level_note && (
              <span className="text-xs text-amber-600 italic max-w-sm text-right">{doc.document_level_note}</span>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {findings.map((f) => (
              <div key={f.evaluation_id} className="px-6 py-4">
                <div className="flex flex-wrap items-start gap-2">
                  <Badge value={f.compliance_status} styleMap={FINDING_BADGE} />
                  {f.finding_kind && f.finding_kind !== 'COMPLIANT' && f.finding_kind !== 'UNCERTAIN' && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{f.finding_kind.replace(/_/g, ' ')}</span>
                  )}
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs font-mono text-blue-700">{f.rule_id}</span>
                  <span className="text-xs text-slate-400">Page {f.page_number}</span>
                  {f.human_review_required && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700">⚑ Review Required</span>
                  )}
                  {f.quote_verified && (
                    <span className="rounded bg-green-50 px-1.5 py-0.5 text-xs text-green-700">✓ Quote Verified</span>
                  )}
                  <span className="text-xs text-slate-400 ml-auto">{((f.confidence || 0) * 100).toFixed(0)}% confidence</span>
                </div>

                <p className="mt-2 text-sm text-slate-700">{f.explanation}</p>

                {/* Evidence quote */}
                {f.evidence_quote && (
                  <blockquote className="mt-2 border-l-2 border-blue-300 pl-3 text-xs italic text-slate-600">
                    "{f.evidence_quote}"
                  </blockquote>
                )}

                {/* Missing items */}
                {f.missing_items?.length > 0 && (
                  <div className="mt-2">
                    <span className="text-xs font-medium text-amber-700">Missing: </span>
                    {f.missing_items.map((m, i) => (
                      <span key={i} className="mr-1 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">{m}</span>
                    ))}
                  </div>
                )}

                {/* Review reasons */}
                {f.review_reasons?.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {f.review_reasons.map((r, i) => (
                      <span key={i} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">{r.replace(/_/g, ' ')}</span>
                    ))}
                  </div>
                )}

                {f.source_reference && (
                  <p className="mt-2 text-xs text-slate-400">
                    <span className="font-medium">Source:</span> {f.source_reference}
                    {f.official_source_url && (
                      <> · <a href={f.official_source_url} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">Official Source ↗</a></>
                    )}
                  </p>
                )}

                {(f.reviewed_by || f.reviewer_notes) && (
                  <div className="mt-2 rounded bg-slate-50 px-3 py-2 text-xs">
                    {f.reviewed_by && <span className="text-slate-500">Reviewed by {f.reviewed_by}</span>}
                    {f.reviewer_notes && <span className="ml-2 text-slate-700">— {f.reviewer_notes}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Paragraphs */}
      {doc.paragraphs?.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <summary className="cursor-pointer px-6 py-4 font-semibold text-slate-800 hover:bg-slate-50 list-none">
            Extracted Sections ({doc.paragraphs.length})
          </summary>
          <div className="border-t border-slate-100 divide-y divide-slate-50 max-h-96 overflow-y-auto">
            {doc.paragraphs.map((p) => (
              <div key={p.paragraph_id} className="px-6 py-3">
                <div className="mb-1 flex gap-2 text-xs text-slate-400">
                  <span>Page {p.page_number}</span>
                  <span>§{p.section_index}</span>
                  {p.heading_context && <span className="text-slate-500">{p.heading_context}</span>}
                  <span>{p.word_count} words</span>
                  {p.is_ocr && <span className="rounded bg-orange-100 px-1.5 py-0.5 text-xs text-orange-700">OCR Extracted</span>}
                </div>
                <p className="text-sm text-slate-700">{p.text}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
