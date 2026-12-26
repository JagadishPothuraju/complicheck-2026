import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  registerOrganization,
  listOrganizations,
  updateOrganization,
} from '../api/complicheckClient'

const CATEGORIES = ['NBFC', 'Lending Companies', 'BPO / BPM', 'Fintech']

const EMPTY_FORM = {
  name: '',
  industry_category: '',
  subcategory: '',
  legal_entity_name: '',
  registration_number: '',
}

export default function Organizations() {
  const { token, user } = useAuth()

  const [orgs, setOrgs] = useState([])
  const [loadingOrgs, setLoadingOrgs] = useState(true)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingOrg, setEditingOrg] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function fetchOrgs() {
    try {
      setLoadingOrgs(true)
      const data = await listOrganizations(token)
      setOrgs(data)
    } catch (err) {
      console.error('Failed to load organizations:', err)
    } finally {
      setLoadingOrgs(false)
    }
  }

  useEffect(() => {
    fetchOrgs()
  }, [token])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function startEdit(org) {
    setEditingOrg(org)
    setForm({
      name: org.name,
      industry_category: org.industry_category,
      subcategory: org.subcategory || '',
      legal_entity_name: org.legal_entity_name || '',
      registration_number: org.registration_number || '',
    })
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditingOrg(null)
    setForm(EMPTY_FORM)
    setError('')
    setSuccess('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      if (editingOrg) {
        await updateOrganization(token, editingOrg.org_id, {
          name: form.name,
          industry_category: form.industry_category,
          subcategory: form.subcategory || undefined,
          legal_entity_name: form.legal_entity_name || undefined,
          registration_number: form.registration_number || undefined,
        })
        setSuccess(`Organization "${form.name}" updated successfully.`)
      } else {
        const result = await registerOrganization(token, {
          name: form.name,
          industry_category: form.industry_category,
          subcategory: form.subcategory || undefined,
          legal_entity_name: form.legal_entity_name || undefined,
          registration_number: form.registration_number || undefined,
          selected_domains: [],
        })
        setSuccess(`Organization registered. ID: ${result.org_id}`)
      }
      setForm(EMPTY_FORM)
      setEditingOrg(null)
      await fetchOrgs()
    } catch (err) {
      setError(err.message || 'Operation failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500'

  const isAdmin = user?.role === 'admin'
  const canCreate = isAdmin || (user?.role === 'org_user' && !user?.organization_id)

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organizations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Register and manage compliance workspaces.
        </p>
      </div>

      {canCreate && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-5 text-lg font-semibold text-slate-800">
            {editingOrg ? `Edit: ${editingOrg.name}` : 'Register New Organization'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Organization Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={256}
                className={inputClass}
                placeholder="e.g. Acme Financial Services"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Industry Category *
              </label>
              <select
                name="industry_category"
                value={form.industry_category}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Subcategory
              </label>
              <input
                name="subcategory"
                value={form.subcategory}
                onChange={handleChange}
                className={inputClass}
                placeholder="e.g. Microfinance"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Legal Entity Name
              </label>
              <input
                name="legal_entity_name"
                value={form.legal_entity_name}
                onChange={handleChange}
                className={inputClass}
                placeholder="Registered legal name"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Registration Number
              </label>
              <input
                name="registration_number"
                value={form.registration_number}
                onChange={handleChange}
                className={inputClass}
                placeholder="CIN / RBI registration"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}
          {success && (
            <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting
                ? editingOrg ? 'Saving...' : 'Registering...'
                : editingOrg ? 'Save Changes' : 'Register Organization'}
            </button>
            {editingOrg && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div>
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Your Organizations</h2>
        {loadingOrgs ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : orgs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-slate-500">No organizations yet.</p>
            {canCreate && (
              <p className="mt-1 text-sm text-slate-400">
                Use the form above to register your first organization.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {orgs.map((org) => (
              <div
                key={org.org_id}
                className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{org.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        org.status === 'Active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {org.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {org.industry_category}
                    {org.subcategory ? ` · ${org.subcategory}` : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">ID: {org.org_id}</p>
                  {org.selected_domains?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {org.selected_domains.map((d) => (
                        <span
                          key={d}
                          className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {(isAdmin || user?.organization_id === org.org_id) && (
                  <button
                    onClick={() => startEdit(org)}
                    className="ml-4 shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
