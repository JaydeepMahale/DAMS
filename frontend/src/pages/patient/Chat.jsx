import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { format } from 'date-fns'
import client from '../../api/client'
import { useAuth } from '../../context/AuthContext'

export default function PatientChat() {
  const { user } = useAuth()
  const [threads, setThreads] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    client.get('/chat/threads').then((r) => {
      setThreads(r.data)
      if (r.data.length) selectThread(r.data[0].id)
    })
  }, [])

  const selectThread = async (id) => {
    setActive(id)
    const { data } = await client.get(`/chat/threads/${id}`)
    setMessages(data.messages)
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (e) => {
    e.preventDefault()
    if (!text.trim() || !active) return
    const { data } = await client.post(`/chat/threads/${active}/messages`, { content: text })
    setMessages((m) => [...m, data])
    setText('')
  }

  return (
    <div className="flex h-[calc(100vh-12rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <aside className="w-72 border-r border-slate-100 bg-slate-50 p-4">
        <h3 className="mb-3 font-semibold">Conversations</h3>
        <ul className="space-y-1">
          {threads.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => selectThread(t.id)}
                className={`w-full rounded-xl px-3 py-2 text-left text-sm ${active === t.id ? 'bg-primary-100 font-medium text-primary-800' : 'hover:bg-white'}`}
              >
                Appointment #{t.appointment_id}
              </button>
            </li>
          ))}
          {threads.length === 0 && <p className="text-sm text-slate-500">No chats yet. Book an appointment first.</p>}
        </ul>
      </aside>
      <section className="flex flex-1 flex-col">
        <header className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-semibold">Secure messaging</h3>
          <p className="text-sm text-slate-500">End-to-end care team chat</p>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {messages.map((m) => {
            const mine = m.sender_id === user?.id
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-md rounded-2xl px-4 py-2.5 ${mine ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                  {!mine && <p className="mb-0.5 text-xs font-medium opacity-70">{m.sender_name}</p>}
                  <p className="text-sm">{m.content}</p>
                  <p className={`mt-1 text-xs ${mine ? 'text-primary-100' : 'text-slate-400'}`}>
                    {format(new Date(m.created_at), 'h:mm a')}
                  </p>
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-4">
          <input
            className="input flex-1"
            placeholder="Type your message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!active}
          />
          <button type="submit" className="btn-primary !px-4" disabled={!active}>
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>
    </div>
  )
}
