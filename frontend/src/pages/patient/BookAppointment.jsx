import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../../api/client'

export default function BookAppointment() {
  const navigate = useNavigate()
  const [doctors, setDoctors] = useState([])
  const [form, setForm] = useState({
    doctor_id: '',
    scheduled_at: '',
    appointment_type: 'video',
    reason: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    client.get('/doctors').then((r) => setDoctors(r.data))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await client.post('/appointments', {
        ...form,
        doctor_id: Number(form.doctor_id),
        scheduled_at: new Date(form.scheduled_at).toISOString(),
      })
      navigate('/patient/appointments')
    } catch (err) {
      setError(err.response?.data?.detail || 'Booking failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h2 className="text-2xl font-bold">Book Appointment</h2>
      <form onSubmit={handleSubmit} className="card space-y-4">
        {error && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{String(error)}</p>}
        <div>
          <label className="label">Doctor</label>
          <select className="input" value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })} required>
            <option value="">Select doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name} — {d.specialty} (₹{d.consultation_fee})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Date & time</label>
          <input className="input" type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} required />
        </div>
        <div>
          <label className="label">Type</label>
          <select className="input" value={form.appointment_type} onChange={(e) => setForm({ ...form, appointment_type: e.target.value })}>
            <option value="in_person">In person</option>
            <option value="video">Video</option>
            <option value="phone">Phone</option>
          </select>
        </div>
        <div>
          <label className="label">Reason</label>
          <textarea className="input" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? 'Booking...' : 'Confirm booking'}
        </button>
      </form>
    </div>
  )
}
