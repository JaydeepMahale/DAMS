import { useEffect, useState } from 'react'
import client from '../../api/client'

export default function AdminPatients() {
  const [patients, setPatients] = useState([])

  useEffect(() => {
    client.get('/admin/patients').then((r) => setPatients(r.data)).catch(() => {})
  }, [])

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Patients</h1>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50">
            <tr>
              <th className="px-5 py-3 font-medium text-slate-600">Name</th>
              <th className="px-5 py-3 font-medium text-slate-600">Email</th>
              <th className="px-5 py-3 font-medium text-slate-600">Insurance</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} className="border-b border-slate-50">
                <td className="px-5 py-4 font-medium">{p.name}</td>
                <td className="px-5 py-4 text-slate-500">{p.email}</td>
                <td className="px-5 py-4">{p.insurance || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
