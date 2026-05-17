import { useEffect, useState } from 'react'
import { Calendar } from 'lucide-react'
import client from '../../api/client'

export default function AdminActivity() {
  const [log, setLog] = useState([])

  useEffect(() => {
    client.get('/admin/dashboard').then((r) => setLog(r.data.activity_log || []))
  }, [])

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Activity Log</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <ul className="space-y-4">
          {log.map((item) => (
            <li key={item.id} className="flex gap-4 border-b border-slate-50 pb-4 last:border-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50">
                <Calendar className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <p className="text-slate-800">{item.message}</p>
                <p className="text-sm text-slate-400">{item.time}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
