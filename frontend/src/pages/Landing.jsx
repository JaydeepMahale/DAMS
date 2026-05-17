import { Link } from 'react-router-dom'
import { Activity, Calendar, MessageCircle, Shield, Stethoscope } from 'lucide-react'

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-primary-900 to-slate-900 text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 font-bold text-xl">
          <Activity className="h-7 w-7 text-primary-400" />
          DAMS
        </div>
        <div className="flex gap-3">
          <Link to="/login?role=patient" className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-white/10">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary !bg-primary-500">
            Get started
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <p className="mb-4 inline-block rounded-full bg-primary-500/20 px-4 py-1 text-sm text-primary-200">
          Healthcare Appointment Management
        </p>
        <h1 className="mb-6 text-5xl font-bold leading-tight tracking-tight md:text-6xl">
          Book care. Chat with doctors.
          <br />
          <span className="text-primary-300">Manage claims seamlessly.</span>
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-300">
          A full-stack platform for patients, doctors, and administrators — appointments,
          secure messaging, insurance claims with S3 document storage, and regulatory integrations.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/register" className="btn-primary !px-8 !py-3">
            Create account
          </Link>
          <Link to="/login?role=doctor" className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/20">
            Demo login
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 md:grid-cols-4">
        {[
          { icon: Calendar, title: 'Appointments', desc: 'Book, reschedule, and track visits' },
          { icon: MessageCircle, title: 'Patient Chat', desc: 'Secure messaging with your care team' },
          { icon: Shield, title: 'Claims & IRDAI', desc: 'Upload docs to S3, regulatory validation' },
          { icon: Stethoscope, title: 'Doctor Portal', desc: 'Schedule management and consultations' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <Icon className="mb-3 h-8 w-8 text-primary-400" />
            <h3 className="mb-1 font-semibold">{title}</h3>
            <p className="text-sm text-slate-400">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
