import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react'
import client from '../../api/client'

function getWsUrl(roomId) {
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${window.location.host}/ws/video/${roomId}`
}

function VideoRoom({ appointmentId, session, onEnd }) {
  const localRef = useRef(null)
  const remoteRef = useRef(null)
  const pcRef = useRef(null)
  const wsRef = useRef(null)
  const [muted, setMuted] = useState(false)
  const [videoOff, setVideoOff] = useState(false)
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState('')
  const localStreamRef = useRef(null)

  useEffect(() => {
    const roomId = session.room_code
    let cancelled = false

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        localStreamRef.current = stream
        if (localRef.current) localRef.current.srcObject = stream

        const pc = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
        })
        pcRef.current = pc
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))
        pc.ontrack = (e) => {
          if (remoteRef.current) remoteRef.current.srcObject = e.streams[0]
          setConnected(true)
        }
        pc.onicecandidate = (e) => {
          if (e.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'ice', candidate: e.candidate }))
          }
        }

        const ws = new WebSocket(getWsUrl(roomId))
        wsRef.current = ws
        ws.onopen = async () => {
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          ws.send(JSON.stringify({ type: 'offer', sdp: offer }))
        }
        ws.onmessage = async (ev) => {
          const msg = JSON.parse(ev.data)
          if (msg.type === 'offer' && !pc.currentRemoteDescription) {
            await pc.setRemoteDescription(msg.sdp)
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            ws.send(JSON.stringify({ type: 'answer', sdp: answer }))
          } else if (msg.type === 'answer') {
            await pc.setRemoteDescription(msg.sdp)
          } else if (msg.type === 'ice' && msg.candidate) {
            await pc.addIceCandidate(msg.candidate)
          }
        }
      } catch (err) {
        setError(err.message || 'Camera/microphone access denied')
      }
    }

    start()
    return () => {
      cancelled = true
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
      pcRef.current?.close()
      wsRef.current?.close()
    }
  }, [session.room_code])

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = muted
    })
    setMuted(!muted)
  }

  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = videoOff
    })
    setVideoOff(!videoOff)
  }

  const endCall = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    pcRef.current?.close()
    wsRef.current?.close()
    onEnd()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900">
      <div className="flex items-center justify-between px-6 py-4 text-white">
        <div>
          <p className="font-semibold">{session.doctor_name}</p>
          <p className="text-sm text-slate-400">{session.specialty} · Room {session.room_code}</p>
        </div>
        <p className="text-sm text-slate-400">
          {connected ? 'Connected' : 'Waiting for doctor…'}
        </p>
      </div>

      {error && (
        <p className="mx-6 rounded-lg bg-red-500/20 px-4 py-2 text-sm text-red-200">{error}</p>
      )}

      <div className="relative flex flex-1 gap-4 p-4">
        <video
          ref={remoteRef}
          autoPlay
          playsInline
          className="h-full w-full flex-1 rounded-2xl bg-slate-800 object-cover"
        />
        {!connected && (
          <div className="absolute inset-4 flex items-center justify-center rounded-2xl bg-slate-800/90">
            <p className="text-slate-400">Waiting for {session.doctor_name} to join…</p>
          </div>
        )}
        <video
          ref={localRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-8 right-8 h-36 w-48 rounded-xl border-2 border-white/20 object-cover shadow-lg"
        />
      </div>

      <div className="flex items-center justify-center gap-4 pb-8">
        <button
          type="button"
          onClick={toggleMute}
          className={`rounded-full p-4 ${muted ? 'bg-red-500' : 'bg-slate-700'} text-white`}
        >
          {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
        </button>
        <button
          type="button"
          onClick={endCall}
          className="rounded-full bg-red-600 p-4 text-white hover:bg-red-700"
        >
          <PhoneOff className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={toggleVideo}
          className={`rounded-full p-4 ${videoOff ? 'bg-red-500' : 'bg-slate-700'} text-white`}
        >
          {videoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
        </button>
      </div>
    </div>
  )
}

export default function PatientVideoCall() {
  const { appointmentId } = useParams()
  const [sessions, setSessions] = useState([])
  const [activeSession, setActiveSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    client
      .get('/patient/video-sessions')
      .then((r) => setSessions(r.data))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (appointmentId) {
      client
        .get(`/patient/video-sessions/${appointmentId}`)
        .then((r) => setActiveSession(r.data))
        .catch(() => setActiveSession(null))
    }
  }, [appointmentId])

  if (activeSession) {
    return (
      <VideoRoom
        appointmentId={appointmentId}
        session={activeSession}
        onEnd={() => {
          setActiveSession(null)
          window.history.replaceState(null, '', '/patient/video')
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Video Consultation</h2>
        <p className="text-slate-500">Join your scheduled video appointments</p>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <Video className="mx-auto mb-3 h-12 w-12 text-slate-300" />
          <p className="text-slate-600">No upcoming video appointments.</p>
          <Link to="/patient/book" className="mt-4 inline-block text-primary-600 hover:underline">
            Book a video consultation →
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {sessions.map((s) => (
            <li
              key={s.appointment_id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-semibold text-slate-900">{s.doctor_name}</p>
                <p className="text-sm text-slate-500">{s.specialty}</p>
                <p className="mt-1 text-sm text-primary-600">
                  {format(new Date(s.scheduled_at), 'EEEE, MMM d · h:mm a')}
                </p>
                <p className="text-xs text-slate-400">Room: {s.room_code}</p>
              </div>
              <Link
                to={`/patient/video/${s.appointment_id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
              >
                <Video className="h-4 w-4" />
                Join call
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
