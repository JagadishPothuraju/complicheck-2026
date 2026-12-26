import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  listOrganizations,
  getDomainsByCategory,
  getDocumentHierarchy,
  uploadDocument,
} from '../api/complicheckClient'

const MAX_BYTES = 20 * 1024 * 1024

export default function Upload() {
  const { token, user } = useAuth()
  const navigate = useNavigate()

  const [orgs, setOrgs] = useState([])
  const [domains, setDomains] = useState([])
  const [hierarchy, setHierarchy] = useState({ groups: [] })

  const [form, setForm] = useState({
    organization_id: user?.organization_id || '',
    upload_mode: 'STRUCTURED',
    title: '',
    custom_description: '',
    domain_codes: [],
    document_group_code: '',
    document_type_id: '',
    owner: '',
    effective_date: '',
    version: '1.0',
  })
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  // Load organizations
  useEffect(() => {
    listOrganizations(token)
      .then((data) => {
        setOrgs(data)
        if (!form.organization_id && data.length > 0) {
          const orgId = data[0].org_id
          setForm((f) => ({ ...f, organization_id: orgId }))
        }
      })
      .catch(console.error)
  }, [token])

  // Load domains when org changes
  const selectedOrg = orgs.find((o) => o.org_id === form.organization_id)
  useEffect(() => {
    if (!selectedOrg) return
    getDomainsByCategory(selectedOrg.industry_category)
      .then(setDomains)
      .catch(console.error)
  }, [selectedOrg?.industry_category])

  // Load document hierarchy for structured uploads
  useEffect(() => {
    if (form.upload_mode !== 'STRUCTURED') {
      setHierarchy({ groups: [] })
      return
    }
    const domCode = form.domain_codes[0]
    getDocumentHierarchy({
      category: selectedOrg?.industry_category,
      domain: domCode || undefined,
    })
      .then(setHierarchy)
      .catch(console.error)
  }, [form.upload_mode, form.domain_codes[0], selectedOrg?.industry_category])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    if (type === 'checkbox') {
      setForm((f) => ({
        ...f,
        domain_codes: checked
          ? [...f.domain_codes, value]
          : f.domain_codes.filter((d) => d !== value),
      }))
    } else {
      setForm((f) => ({ ...f, [name]: value }))
    }
  }

  function handleFileChange(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > MAX_BYTES) {
      setError('File exceeds 20 MB limit.')
      return
    }
    setFile(f)
    setError('')
    if (!form.title) {
      setForm((prev) => ({ ...prev, title: f.name.replace(/\.[^.]+$/, '') }))
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) { setError('Please select a file.'); return }
    if (!form.organization_id) { setError('Select an organization.'); return }
    setSubmitting(true)
    setError('')
    setResult(null)

    try {
      const payload = {
        organization_id: form.organization_id,
        upload_mode: form.upload_mode,
        title: form.title,
        file,
        ...(form.custom_description && { custom_description: form.custom_description }),
        ...(form.domain_codes.length && { domain_codes: form.domain_codes }),
        ...(form.document_group_code && { document_group_code: form.document_group_code }),
        ...(form.document_type_id && { document_type_id: form.document_type_id }),
        ...(form.owner && { owner: form.owner }),
        ...(form.effective_date && { effective_date: form.effective_date }),
        version: form.version,
      }
      const data = await uploadDocument(token, payload)
      setResult(data)
    } catch (err) {
      setError(err.message || 'Upload failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500'

  if (result) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Upload Complete</h1>
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <p className="font-semibold text-green-800">Document uploaded successfully</p>
          <p className="mt-1 text-sm text-green-700">
            ID: <span className="font-mono">{result.document_id}</span>
          </p>
          <p className="mt-0.5 text-sm text-green-700">
            Processing status: <strong>{result.processing_status}</strong>
            {result.section_count > 0 && ` · ${result.section_count} sections extracted`}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate(`/documents/${result.document_id}`)}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            View Document
          </button>
          <button
            onClick={() => { setResult(null); setFile(null) }}
            className="rounded-lg border px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Upload Another
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Upload Document</h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload compliance documents for AI classification and regulatory evaluation.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Organization */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-slate-800">Organization & Upload Mode</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Organization *
              </label>
              <select
                name="organization_id"
                value={form.organization_id}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="">Select organization</option>
                {orgs.map((o) => (
                  <option key={o.org_id} value={o.org_id}>{o.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Upload Mode *
              </label>
              <select
                name="upload_mode"
                value={form.upload_mode}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="STRUCTURED">Structured (taxonomy-tagged)</option>
                <option value="GENERIC">Generic (AI will classify)</option>
              </select>
            </div>
          </div>
        </div>

        {/* File & title */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-slate-800">File & Metadata</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              File * (PDF, DOCX, TXT — max 20 MB)
            </label>
            <input
              type="file"
              accept=".pdf,.docx,.doc,.txt,.xlsx,.csv"
              onChange={handleFileChange}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-blue-700"
            />
            {file && (
              <p className="mt-1 text-xs text-slate-500">
                {file.name} · {(file.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Document Title *
            </label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={512}
              className={inputClass}
              placeholder="e.g. Data Privacy Policy v2.1"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              name="custom_description"
              value={form.custom_description}
              onChange={handleChange}
              rows={2}
              className={inputClass}
              placeholder="Brief description of this document's purpose"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Owner</label>
              <input name="owner" value={form.owner} onChange={handleChange} className={inputClass} placeholder="Name / team" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Effective Date</label>
              <input name="effective_date" type="date" value={form.effective_date} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Version</label>
              <input name="version" value={form.version} onChange={handleChange} className={inputClass} placeholder="1.0" />
            </div>
          </div>
        </div>

        {/* Domain tags */}
        {domains.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold text-slate-800">Compliance Domains</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {domains.map((d) => (
                <label
                  key={d.code}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    name="domain_codes"
                    value={d.code}
                    checked={form.domain_codes.includes(d.code)}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{d.name}</p>
                    <p className="text-xs text-slate-400">{d.code}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Document type (structured only) */}
        {form.upload_mode === 'STRUCTURED' && hierarchy.groups?.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-slate-800">Document Type</h2>
            <select
              name="document_group_code"
              value={form.document_group_code}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select document group</option>
              {hierarchy.groups.map((g) => (
                <option key={g.group_code} value={g.group_code}>{g.group_name}</option>
              ))}
            </select>
            {form.document_group_code && (
              <select
                name="document_type_id"
                value={form.document_type_id}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select document type</option>
                {hierarchy.groups
                  .find((g) => g.group_code === form.document_group_code)
                  ?.document_types.map((dt) => (
                    <option key={dt.doc_type_id} value={dt.doc_type_id}>{dt.name}</option>
                  ))}
              </select>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? 'Uploading…' : 'Upload Document'}
        </button>
      </form>
    </div>
  )
}
