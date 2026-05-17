import { useEffect, useState } from 'react'
import client from '../api/client'

export default function Regulatory() {
  const [irdai, setIrdaI] = useState([])
  const [oecd, setOecd] = useState([])
  const [naic, setNaic] = useState([])

  useEffect(() => {
    client.get('/regulatory/irdai/insurers').then((r) => setIrdaI(r.data.data))
    client.get('/regulatory/oecd/health').then((r) => setOecd(r.data.data))
    client.get('/regulatory/naic/guidelines').then((r) => setNaic(r.data.data))
  }, [])

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Regulatory Integrations</h2>
      <section className="card">
        <h3 className="mb-3 font-semibold text-primary-700">IRDAI — Insurer Registry</h3>
        <ul className="space-y-2 text-sm">
          {irdai.map((i) => (
            <li key={i.code} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>{i.name}</span>
              <span className="text-slate-500">{i.code} · {i.type}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h3 className="mb-3 font-semibold text-primary-700">OECD — Health Indicators (India)</h3>
        <ul className="space-y-2 text-sm">
          {oecd.map((i, idx) => (
            <li key={idx} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>{i.indicator}</span>
              <span>{i.value} {i.unit}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h3 className="mb-3 font-semibold text-primary-700">NAIC — Guidelines</h3>
        <ul className="space-y-2 text-sm">
          {naic.map((g) => (
            <li key={g.id} className="rounded-lg bg-slate-50 px-3 py-2">
              <span className="font-medium">{g.id}</span> — {g.title}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
