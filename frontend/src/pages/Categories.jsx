import { useEffect, useState } from 'react'
import {
  getIndustryCategories,
  getDomainsByCategory,
  getDocumentHierarchy,
} from '../api/complicheckClient'

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [domains, setDomains] = useState([])
  const [hierarchy, setHierarchy] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedDomain, setSelectedDomain] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getIndustryCategories()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    getDomainsByCategory(selectedCategory || undefined)
      .then(setDomains)
      .catch(console.error)
    setSelectedDomain('')
  }, [selectedCategory])

  useEffect(() => {
    setHierarchy(null)
    getDocumentHierarchy({
      category: selectedCategory || undefined,
      domain: selectedDomain || undefined,
      search: search || undefined,
    })
      .then(setHierarchy)
      .catch(console.error)
  }, [selectedCategory, selectedDomain, search])

  if (loading) return <p className="text-sm text-slate-400">Loading taxonomy…</p>

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Industry Categories & Domains</h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse the 5-level regulatory taxonomy: Category → Domain → Group → Document Type.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.code} value={c.code}>{c.name}</option>
          ))}
        </select>

        <select
          value={selectedDomain}
          onChange={(e) => setSelectedDomain(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All Domains</option>
          {domains.map((d) => (
            <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
          ))}
        </select>

        <input
          type="search"
          placeholder="Search document types…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
      </div>

      {/* Category cards */}
      {!selectedCategory && (
        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((cat) => (
            <button
              key={cat.code}
              onClick={() => setSelectedCategory(cat.code)}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm hover:border-blue-400 hover:shadow-md transition-all"
            >
              <h3 className="font-semibold text-slate-800">{cat.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{cat.applicability_note}</p>
              {cat.default_domains?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {cat.default_domains.map((d) => (
                    <span key={d} className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700">
                      {d}
                    </span>
                  ))}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Domain list */}
      {selectedCategory && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold text-slate-800">
              Compliance Domains
              {selectedCategory && ` for ${categories.find((c) => c.code === selectedCategory)?.name}`}
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {domains.map((d) => (
              <button
                key={d.code}
                onClick={() => setSelectedDomain(d.code === selectedDomain ? '' : d.code)}
                className={`flex w-full items-start justify-between px-6 py-4 text-left hover:bg-slate-50 ${
                  d.code === selectedDomain ? 'bg-blue-50' : ''
                }`}
              >
                <div>
                  <span className="font-medium text-slate-800">{d.name}</span>
                  <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                    {d.code}
                  </span>
                  {d.description && (
                    <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">{d.description}</p>
                  )}
                </div>
                <span className="ml-4 shrink-0 text-xs text-blue-600">
                  {d.code === selectedDomain ? 'Selected ✓' : 'Filter'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Document hierarchy */}
      {hierarchy && hierarchy.groups?.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-semibold text-slate-800">
            Document Groups & Types ({hierarchy.groups.length} groups)
          </h2>
          {hierarchy.groups.map((group) => (
            <details key={group.group_code} className="rounded-xl border border-slate-200 bg-white shadow-sm" open>
              <summary className="cursor-pointer px-6 py-4 font-medium text-slate-800 hover:bg-slate-50 list-none flex justify-between items-center">
                <span>
                  {group.group_name}
                  <span className="ml-2 text-xs text-slate-400">{group.group_code}</span>
                </span>
                <span className="text-xs text-slate-400">
                  {group.document_types.length} types
                </span>
              </summary>
              <div className="border-t border-slate-100 divide-y divide-slate-50">
                {group.document_types.map((dt) => (
                  <div key={dt.doc_type_id} className="px-6 py-3">
                    <div className="flex flex-wrap items-start gap-2">
                      <span className="text-sm font-medium text-slate-800">{dt.name}</span>
                      {dt.is_generic_option && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">
                          Generic
                        </span>
                      )}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                        {dt.catalogue_status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700">
                        {dt.primary_domain_code}
                      </span>
                      {dt.cross_domain_codes?.map((c) => (
                        <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                          {c}
                        </span>
                      ))}
                    </div>
                    {dt.description && (
                      <p className="mt-1 text-xs text-slate-400">{dt.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}
