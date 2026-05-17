import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Upload } from 'lucide-react'
import client from '../../api/client'

export default function PatientClaims() {
  const [claims, setClaims] = useState([])
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [uploadId, setUploadId] = useState(null)

  const load = () => client.get('/claims').then((r) => setClaims(r.data))
  useEffect(() => { load() }, [])

  const create = async (e) => {
    e.preventDefault()
    await client.post('/claims', { amount: parseFloat(amount), description })
    setAmount('')
    setDescription('')
    load()
  }

  const upload = async (claimId, file) => {
    const fd = new FormData()
    fd.append('file', file)
    await client.post(`/claims/${claimId}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    load()
  }

  const submit = async (id) => {
    await client.post(`/claims/${id}/submit`)
    load()
  }

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Insurance Claims</h2>
      <form onSubmit={create} className="card max-w-lg space-y-4">
        <h3 className="font-semibold">New claim</h3>
        <div>
          <label className="label">Amount (INR)</label>
          <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">Create draft</button>
      </form>

      <div className="space-y-4">
        {claims.map((c) => (
          <article key={c.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-semibold">{c.claim_number}</p>
                <p className="text-sm text-slate-500">₹{c.amount.toLocaleString()} · {c.status}</p>
                <p className="text-xs text-slate-400">{format(new Date(c.created_at), 'PPp')}</p>
              </div>
              <div className="flex gap-2">
                {c.status === 'draft' && (
                  <>
                    <label className="btn-secondary cursor-pointer gap-2">
                      <Upload className="h-4 w-4" />
                      Upload doc
                      <input type="file" className="hidden" onChange={(e) => e.target.files[0] && upload(c.id, e.target.files[0])} />
                    </label>
                    <button onClick={() => submit(c.id)} className="btn-primary">Submit</button>
                  </>
                )}
              </div>
            </div>
            {c.documents?.length > 0 && (
              <ul className="mt-3 text-sm text-slate-600">
                {c.documents.map((d) => (
                  <li key={d.id}>📎 {d.file_name}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
