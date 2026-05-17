import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import PatientLayout from './components/PatientLayout'
import DoctorLayout from './components/DoctorLayout'
import AdminLayout from './components/AdminLayout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import PatientDashboard from './pages/patient/Dashboard'
import PatientAppointments from './pages/patient/Appointments'
import BookAppointment from './pages/patient/BookAppointment'
import PatientChat from './pages/patient/Chat'
import PatientClaims from './pages/patient/Claims'
import PatientVideoCall from './pages/patient/VideoCall'
import DailyRoutine from './pages/patient/DailyRoutine'
import DoctorDashboard from './pages/doctor/Dashboard'
import DoctorSchedule from './pages/doctor/Schedule'
import DoctorQueue from './pages/doctor/Queue'
import DoctorRecords from './pages/doctor/Records'
import DoctorSettings from './pages/doctor/Settings'
import DoctorChat from './pages/doctor/Chat'
import AdminDashboard from './pages/admin/Dashboard'
import AdminDoctors from './pages/admin/Doctors'
import AdminPatients from './pages/admin/Patients'
import AdminActivity from './pages/admin/Activity'
import AdminSettings from './pages/admin/Settings'
import Regulatory from './pages/Regulatory'

function RoleRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'patient') return <Navigate to="/patient" replace />
  if (user.role === 'doctor') return <Navigate to="/doctor" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  const { loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<RoleRedirect />} />

      <Route element={<ProtectedRoute roles={['patient']} />}>
        <Route element={<PatientLayout />}>
          <Route path="/patient" element={<PatientDashboard />} />
          <Route path="/patient/appointments" element={<PatientAppointments />} />
          <Route path="/patient/book" element={<BookAppointment />} />
          <Route path="/patient/video" element={<PatientVideoCall />} />
          <Route path="/patient/video/:appointmentId" element={<PatientVideoCall />} />
          <Route path="/patient/routine" element={<DailyRoutine />} />
          <Route path="/patient/chat" element={<PatientChat />} />
          <Route path="/patient/claims" element={<PatientClaims />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['doctor']} />}>
        <Route element={<DoctorLayout />}>
          <Route path="/doctor" element={<DoctorDashboard />} />
          <Route path="/doctor/schedule" element={<DoctorSchedule />} />
          <Route path="/doctor/queue" element={<DoctorQueue />} />
          <Route path="/doctor/records" element={<DoctorRecords />} />
          <Route path="/doctor/settings" element={<DoctorSettings />} />
          <Route path="/doctor/chat" element={<DoctorChat />} />
          <Route path="/doctor/appointments" element={<Navigate to="/doctor/schedule" replace />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/doctors" element={<AdminDoctors />} />
          <Route path="/admin/patients" element={<AdminPatients />} />
          <Route path="/admin/activity" element={<AdminActivity />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/regulatory" element={<Regulatory />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
