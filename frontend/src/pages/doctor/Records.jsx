import { useEffect, useState } from 'react'
import client from '../../api/client'

export default function DoctorRecords() {
  const [appointments, setAppointments] = useState([])

  useEffect(() => {
    client.get('/appointments').then((r) => setAppointments(r.data))
  }, [])

  const patients = [...new Map(
    appointments
      .filter((a) => a.patient_name)
      .map((a) => [a.patient_name, a]),
  ).values()]

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Patient Records</h1>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-5 py-3 font-medium text-slate-600">Patient</th>
              <th className="px-5 py-3 font-medium text-slate-600">Last visit</th>
              <th className="px-5 py-3 font-medium text-slate-600">Reason</th>
              <th className="px-5 py-3 font-medium text-slate-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((a) => (
              <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-5 py-4 font-medium">{a.patient_name}</td>
                <td className="px-5 py-4 text-slate-500">
                  {new Date(a.scheduled_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-4 text-slate-500">{a.reason || '—'}</td>
                <td className="px-5 py-4 capitalize text-slate-500">{a.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {patients.length === 0 && (
          <p className="p-8 text-center text-slate-500">No patient records yet.</p>
        )}
      </div>
    </div>
  )
}
