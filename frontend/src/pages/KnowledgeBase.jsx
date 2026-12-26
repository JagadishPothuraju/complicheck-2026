import { useEffect, useState } from 'react'
import {
  searchRulesVector,
  listRegulatorySources,
  getRuleDetail,
} from '../api/complicheckClient'

export default function KnowledgeBase() {
  const [query, setQuery] = useState('')
  const [searchMode, setSearchMode] = useState('hybrid')
  const [results, setResults] = useState(null)
  const [sources, setSources] = useState([])
  const [selectedRule, setSelectedRule] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingSources, setLoadingSources] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('search')

  useEffect(() => {
    listRegulatorySources()
      .then(setSources)
      .catch(console.error)
      .finally(() => setLoadingSources(false))
  }, [])

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError('')
    setResults(null)
    try {
      const data = await searchRulesVector({ query_text: query, top_k: 10, mode: searchMode })
      setResults(data)
    } catch (err) {
      setError(err.message || 'Search failed.')
    } finally {
      setLoading(false)
    }
  }

  async function openRule(ruleId) {
    try {
      const data = await getRuleDetail(ruleId)
      setSelectedRule(data)
    } catch (err) {
      setError(err.message || 'Failed to load rule.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
        <p className="mt-1 text-sm text-slate-500">
          Semantic search over {sources.length} regulatory sources and master compliance rules.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 w-fit">
        {['search', 'sources'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t === 'search' ? 'Rule Search' : 'Regulatory Sources'}
          </button>
        ))}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {tab === 'search' && (
        <>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. data privacy consent, KYC verification, grievance officer..."
              className="flex-1 min-w-64 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <select
              value={searchMode}
              onChange={(e) => setSearchMode(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="hybrid">Hybrid (BM25 + Vector)</option>
              <option value="dense">Dense (Vector only)</option>
              <option value="sparse">Sparse (BM25 only)</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Searching…' : 'Search'}
            </button>
          </form>

          {results && (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">{results.count} rules matched</p>
              {results.results?.map((r, i) => (
                <div
                  key={r.rule_id || i}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-semibold text-blue-700">{r.rule_id}</span>
                      <span className="ml-3 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                        {r.compliance_domain}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {r.similarity_score !== undefined && (
                        <span className="text-xs text-slate-400">
                          Similarity: {(r.similarity_score * 100).toFixed(0)}%
                        </span>
                      )}
                      <button
                        onClick={() => openRule(r.rule_id)}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        Full Detail →
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{r.rule_description}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                    {r.regulatory_authority && <span>{r.regulatory_authority}</span>}
                    {r.clause_reference && <span>{r.clause_reference}</span>}
                    {r.official_source_url && (
                      <a href={r.official_source_url} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">
                        Source ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Rule Detail modal */}
          {selectedRule && (
            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
              <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{selectedRule.rule?.rule_id}</h3>
                    <p className="mt-0.5 text-sm text-slate-500">{selectedRule.rule?.compliance_domain}</p>
                  </div>
                  <button
                    onClick={() => setSelectedRule(null)}
                    className="ml-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <p className="mt-4 text-sm text-slate-700">{selectedRule.rule?.rule_description}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <div><span className="text-slate-400">Authority:</span> {selectedRule.rule?.regulatory_authority || '—'}</div>
                  <div><span className="text-slate-400">Clause:</span> {selectedRule.rule?.clause_reference || '—'}</div>
                  <div><span className="text-slate-400">Effective Date:</span> {selectedRule.rule?.effective_date || '—'}</div>
                  <div><span className="text-slate-400">Evaluation Type:</span> {selectedRule.rule?.evaluation_type || '—'}</div>
                </div>

                {selectedRule.rule?.expected_evidence && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-slate-400 uppercase">Expected Evidence</p>
                    <p className="mt-1 text-sm text-slate-700">{selectedRule.rule.expected_evidence}</p>
                  </div>
                )}

                {selectedRule.rule?.clause_text && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-slate-400 uppercase">Verbatim Clause Text</p>
                    <blockquote className="mt-1 border-l-2 border-blue-300 pl-3 text-sm italic text-slate-600">
                      {selectedRule.rule.clause_text}
                    </blockquote>
                  </div>
                )}

                {selectedRule.rule?.interpretation_note && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-slate-400 uppercase">Interpretation Note</p>
                    <p className="mt-1 text-sm text-slate-600">{selectedRule.rule.interpretation_note}</p>
                  </div>
                )}

                {selectedRule.rule?.requirement_classification && (
                  <div className="mt-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      Classification: {selectedRule.rule.requirement_classification}
                    </span>
                    {selectedRule.rule?.validation_date && (
                      <span className="ml-2 text-xs text-slate-400">Validated: {selectedRule.rule.validation_date}</span>
                    )}
                  </div>
                )}

                {selectedRule.evidence_mappings?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-slate-400 uppercase">Evidence Mappings</p>
                    <div className="mt-2 space-y-1">
                      {selectedRule.evidence_mappings.map((m, i) => (
                        <div key={i} className="rounded bg-slate-50 px-3 py-2 text-xs">
                          <span className="font-medium">{m.document_type_name}</span>
                          {m.expected_evidence && <span className="ml-2 text-slate-500">{m.expected_evidence}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRule.applicability_by_category?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-slate-400 uppercase">Applicability by Category</p>
                    <div className="mt-2 space-y-1">
                      {selectedRule.applicability_by_category.map((a, i) => (
                        <div key={i} className="rounded bg-slate-50 px-3 py-2 text-xs">
                          <span className="font-medium">{a.industry_category}:</span>{' '}
                          <span className="text-slate-600">{a.applicability_status}</span>
                          {a.how_it_applies && <span className="ml-2 text-slate-400">{a.how_it_applies}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRule.rule?.official_source_url && (
                  <a
                    href={selectedRule.rule.official_source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-block text-sm text-blue-600 hover:underline"
                  >
                    View Official Source ↗
                  </a>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'sources' && (
        <div>
          {loadingSources ? (
            <p className="text-sm text-slate-400">Loading sources…</p>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Authority</th>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {sources.map((s) => (
                    <tr key={s.regulatory_source_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs text-slate-600">{s.regulatory_source_id}</td>
                      <td className="px-5 py-3 text-xs text-slate-700">{s.regulatory_authority}</td>
                      <td className="px-5 py-3 text-xs text-slate-700 max-w-xs">
                        <p className="line-clamp-2">{s.official_title}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{s.reference_no || '—'}</td>
                      <td className="px-5 py-3 text-xs text-slate-500">{s.current_status || '—'}</td>
                      <td className="px-5 py-3">
                        {s.official_source_url ? (
                          <a
                            href={s.official_source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-blue-600 hover:underline"
                          >
                            Link ↗
                          </a>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
