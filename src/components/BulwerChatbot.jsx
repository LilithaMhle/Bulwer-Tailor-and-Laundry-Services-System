import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

const QUICK_QUESTIONS = [
  { label: 'How do I place an order?',           key: 'place_order' },
  { label: 'How do I track my order?',           key: 'track_order' },
  { label: 'How long does tailoring take?',      key: 'tailoring_time' },
  { label: 'How much does delivery cost?',       key: 'delivery_cost' },
  { label: 'What services do you offer?',        key: 'services' },
  { label: 'How do I pay for my order?',         key: 'payment' },
  { label: 'Can I cancel my order?',             key: 'cancel' },
  { label: 'How do I contact support?',          key: 'contact' },
]

const STATIC_ANSWERS = {
  place_order:    "To place an order tap the **+** button on your dashboard or go to **Place Order** in the bottom menu. Choose your service, select your clothing type, pick a collection or delivery option, then pay securely. It only takes a few minutes! 🧺",
  track_order:    "Go to **My Orders** and tap **Track Order** on any active order. You'll see your driver's live GPS location on a map and get real-time status updates as your clothes move through each stage. 📍",
  tailoring_time: "Tailoring times vary by complexity:\n• **Simple alterations** (hems, buttons): 1–2 business days\n• **Dress / suit alterations**: 2–3 business days\n• **Custom tailoring from scratch**: 5–7 business days\nWe'll notify you the moment your order is ready! ✂️",
  delivery_cost:  "Delivery fees are based on your address:\n• **Within Bulwer town**: R30\n• **Surrounding areas** (Donnybrook, Cedarville, Himeville): R60\n• **Further areas**: R80+\nYou can also collect from our store for **free**! 🚚",
  services:       "We offer a full range of clothing care:\n• 👕 **Washing** – from R80\n• 🔥 **Ironing** – from R50\n• ✂️ **Tailoring** – from R120\n• 🧵 **Repairs** – from R60\n• 📏 **Alterations** – from R150\n• 🧼 **Dry Cleaning** – from R200\nAll available via delivery or in-store collection!",
  payment:        "We accept **card payments** (Visa & Mastercard) through our secure checkout. Payment is made upfront when placing your order. You'll receive an invoice automatically after payment. Cash is accepted for in-store collections only. 💳",
  cancel:         "Orders can be cancelled **before a driver is assigned**. Once your clothes have been collected, cancellation isn't possible. Please contact our support team as soon as possible if you need to cancel — we'll do our best to help! 📞",
  contact:        "Reach us through:\n• 💬 **In-app chat** – tap the blue bubble on any page\n• 📞 **Phone / WhatsApp** – see our profile page\n• 🏪 **Visit us** – Bulwer, KwaZulu-Natal\n• ⏰ **Hours** – Mon–Sat 8am–5pm, Sun 9am–1pm\nOur team typically responds within 30 minutes! 😊",
}

const SYSTEM_PROMPT = `You are "Bulwer Assistant", a friendly AI chatbot for Bulwer Tailor & Laundry Services in Bulwer, KwaZulu-Natal, South Africa.

Help customers with:
- Placing orders (washing, ironing, tailoring, repairs, alterations, dry cleaning)
- Tracking orders and delivery status
- Pricing: Washing from R80, Ironing from R50, Tailoring from R120, Repairs from R60, Alterations from R150, Dry Cleaning from R200
- Delivery fees: R30 nearby, R60 surrounding areas, free in-store collection
- Turnaround times: laundry 24–48h, tailoring 2–7 days depending on complexity
- Business hours: Mon–Sat 8am–5pm, Sun 9am–1pm
- Payment: card payments upfront, cash for in-store only

Be warm, concise (under 3 sentences unless listing details), and helpful. Use simple, friendly English. If asked about unrelated topics, politely redirect to laundry/tailoring topics.`

async function callAI(messages, userName) {
  try {
    const key = import.meta.env.VITE_ANTHROPIC_API_KEY
    if (!key) return null

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 600,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages,
          { role: 'system', content: `The customer's name is ${userName || 'there'}.` },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.completion?.content?.[0]?.text || data?.content?.[0]?.text || null
  } catch (error) {
    console.error('callAI error:', error)
    return null
  }
}

function formatText(text) {
  return text.split('\n').map((line, i, arr) => {
    const parts = line.split(/\*\*(.*?)\*\*/g)
    return (
      <span key={i}>
        {parts.map((p, j) => j % 2 === 1 ? <strong key={j} style={{ color: '#fff' }}>{p}</strong> : p)}
        {i < arr.length - 1 && <br />}
      </span>
    )
  })
}

// ── Voice helpers ──────────────────────────────────────────────────────────
function speak(text) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const clean = text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/•/g, '').replace(/\n/g, ' ')
  const utt = new SpeechSynthesisUtterance(clean)
  utt.rate = 1.05; utt.pitch = 1; utt.volume = 0.95
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find(v => v.lang === 'en-ZA') || voices.find(v => v.lang.startsWith('en-') && !v.name.includes('Google')) || voices[0]
  if (preferred) utt.voice = preferred
  window.speechSynthesis.speak(utt)
}

function stopSpeaking() { window.speechSynthesis?.cancel() }

export default function BulwerChatbot() {
  const { profile } = useAuth()
  const firstName = profile?.full_name?.split(' ')[0] || 'there'

  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: `Hi ${firstName}! 👋 I'm **Bulwer Assistant**, your AI helper. Ask me anything about our services, orders, or delivery — or tap a quick question below!` },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(0)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordError, setRecordError] = useState(null)

  const bottomRef = useRef(null)
  const recognitionRef = useRef(null)

  useEffect(() => {
    if (open) { setUnread(0); setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80) }
  }, [open, messages])

  // Match quick question to static answer
  const matchStatic = (text) => {
    const t = text.toLowerCase()
    if (t.includes('place') && t.includes('order')) return STATIC_ANSWERS.place_order
    if (t.includes('track')) return STATIC_ANSWERS.track_order
    if ((t.includes('tailoring') || t.includes('alteration')) && (t.includes('long') || t.includes('time') || t.includes('take'))) return STATIC_ANSWERS.tailoring_time
    if (t.includes('delivery') && (t.includes('cost') || t.includes('fee') || t.includes('price') || t.includes('much'))) return STATIC_ANSWERS.delivery_cost
    if (t.includes('service') || (t.includes('what') && t.includes('offer'))) return STATIC_ANSWERS.services
    if (t.includes('pay') || t.includes('payment') || t.includes('card')) return STATIC_ANSWERS.payment
    if (t.includes('cancel')) return STATIC_ANSWERS.cancel
    if (t.includes('contact') || t.includes('phone') || t.includes('reach') || t.includes('support')) return STATIC_ANSWERS.contact
    return null
  }

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return
    const trimmed = text.trim()
    setMessages(prev => [...prev, { role: 'user', text: trimmed }])
    setInput('')
    setLoading(true)

    const staticAns = matchStatic(trimmed)
    if (staticAns) {
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'assistant', text: staticAns }])
        if (voiceEnabled) speak(staticAns)
        setLoading(false)
        if (!open) setUnread(u => u + 1)
      }, 500)
      return
    }

    const history = [...messages, { role: 'user', text: trimmed }].map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    }))
    const reply = await callAI(history, firstName)
    const fallbacks = [
      "I'm not sure about that, but I can help with orders, tracking, pricing, and our services. What would you like to know? 😊",
      "Great question! For specific queries, feel free to contact our team directly. I can help with orders, tracking, and pricing. 🧺",
      "I'm still learning! For detailed help please contact our support team. I can assist with ordering, pricing, and delivery info. ✂️",
    ]
    const ans = reply || fallbacks[Math.floor(Math.random() * fallbacks.length)]
    setMessages(prev => [...prev, { role: 'assistant', text: ans }])
    if (voiceEnabled) speak(ans)
    setLoading(false)
    if (!open) setUnread(u => u + 1)
  }

  // ── Voice recording ──────────────────────────────────────────────────────
  const toggleRecording = () => {
    setRecordError(null)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { setRecordError('Speech recognition not supported in this browser.'); return }
    if (recording) { recognitionRef.current?.stop(); setRecording(false); return }

    const rec = new SR()
    rec.lang = 'en-ZA'; rec.continuous = false; rec.interimResults = false
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setInput(transcript)
      setRecording(false)
      setTimeout(() => sendMessage(transcript), 200)
    }
    rec.onerror = (e) => { setRecordError('Could not understand audio. Please try again.'); setRecording(false) }
    rec.onend = () => setRecording(false)
    recognitionRef.current = rec
    rec.start()
    setRecording(true)
  }

  const toggleVoice = () => { if (voiceEnabled) stopSpeaking(); setVoiceEnabled(v => !v) }

  return (
    <>
      {/* Floating button — left side so it doesn't cover FAB */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'fixed', bottom: 80, left: 16, zIndex: 200,
          width: 50, height: 50, borderRadius: '50%',
          background: 'linear-gradient(135deg,#1a5fbf,#3882dc)',
          border: '2px solid rgba(56,130,220,0.5)',
          boxShadow: '0 4px 24px rgba(56,130,220,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}
        title="Bulwer Assistant"
      >
        {open
          ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
        }
        {unread > 0 && !open && (
          <span style={{ position:'absolute', top:-4, right:-4, background:'#e05656', color:'#fff', borderRadius:'50%', width:18, height:18, fontSize:10, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>
            {unread}
          </span>
        )}
        {/* Pulse ring */}
        {!open && <span style={{ position:'absolute', inset:0, borderRadius:'50%', border:'2px solid rgba(56,130,220,0.5)', animation:'pulse-ring 2s ease-out infinite' }} />}
      </button>

      {open && (
        <div style={{
          position:'fixed', bottom:138, left:16, zIndex:200,
          width:'min(340px, calc(100vw - 32px))',
          background:'linear-gradient(160deg,rgba(10,31,53,0.97),rgba(4,17,31,0.97))',
          border:'1px solid rgba(56,130,220,0.28)',
          borderRadius:20,
          boxShadow:'0 12px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(56,130,220,0.1)',
          display:'flex', flexDirection:'column', overflow:'hidden',
          maxHeight:'min(500px, calc(100vh - 200px))',
          animation:'chatSlideUp 0.25s ease',
        }}>
          {/* Header */}
          <div style={{ padding:'13px 16px', background:'linear-gradient(135deg,rgba(26,95,191,0.6),rgba(56,130,220,0.3))', borderBottom:'1px solid rgba(56,130,220,0.2)', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'rgba(56,130,220,0.3)', border:'1.5px solid rgba(56,130,220,0.5)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🤖</div>
            <div style={{ flex:1 }}>
              <div style={{ color:'#fff', fontWeight:700, fontSize:13 }}>Bulwer Assistant</div>
              <div style={{ color:'rgba(255,255,255,0.45)', fontSize:10, display:'flex', alignItems:'center', gap:4 }}>
                <span style={{ width:6, height:6, borderRadius:'50%', background:'#3dc47e', display:'inline-block' }}/>
                AI-powered · Always here
              </div>
            </div>
            {/* Voice toggle */}
            <button onClick={toggleVoice} title={voiceEnabled ? 'Disable voice' : 'Enable voice responses'}
              style={{ background:'none', border:`1px solid ${voiceEnabled ? 'rgba(61,196,126,0.5)' : 'rgba(255,255,255,0.15)'}`, borderRadius:8, padding:'4px 8px', cursor:'pointer', fontSize:16 }}>
              {voiceEnabled ? '🔊' : '🔇'}
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'12px 14px', display:'flex', flexDirection:'column', gap:10, minHeight:0 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display:'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', animation:'msgIn 0.2s ease' }}>
                {m.role === 'assistant' && (
                  <div style={{ width:26, height:26, borderRadius:'50%', background:'rgba(56,130,220,0.25)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, flexShrink:0, marginRight:6, marginTop:2 }}>🤖</div>
                )}
                <div style={{
                  maxWidth:'80%', padding:'9px 13px',
                  borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: m.role === 'user' ? 'linear-gradient(135deg,#1a5fbf,#2d7dd9)' : 'rgba(255,255,255,0.06)',
                  border: m.role === 'user' ? 'none' : '1px solid rgba(255,255,255,0.09)',
                  color:'rgba(255,255,255,0.88)', fontSize:13, lineHeight:1.55,
                  boxShadow: m.role === 'user' ? '0 2px 12px rgba(56,130,220,0.3)' : 'none',
                }}>
                  {formatText(m.text)}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display:'flex', gap:5, padding:'10px 14px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.09)', borderRadius:'16px 16px 16px 4px', width:64, alignSelf:'flex-start' }}>
                {[0,1,2].map(d => <div key={d} style={{ width:7, height:7, borderRadius:'50%', background:'#3882dc', animation:`dotBounce 1.2s ${d*0.2}s infinite` }}/>)}
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Quick questions */}
          <div style={{ padding:'8px 12px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:5, flexWrap:'wrap' }}>
            {QUICK_QUESTIONS.map(q => (
              <button key={q.key} onClick={() => sendMessage(q.label)}
                style={{ fontSize:10, padding:'4px 10px', borderRadius:20, background:'rgba(56,130,220,0.12)', border:'1px solid rgba(56,130,220,0.25)', color:'#85b7eb', cursor:'pointer', whiteSpace:'nowrap', fontWeight:600 }}>
                {q.label}
              </button>
            ))}
          </div>

          {/* Record error */}
          {recordError && <div style={{ padding:'4px 14px', fontSize:10, color:'#f5a623' }}>{recordError}</div>}

          {/* Input row */}
          <div style={{ padding:'10px 12px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:8, alignItems:'center' }}>
            {/* Mic button */}
            <button onClick={toggleRecording} title={recording ? 'Stop recording' : 'Speak your question'}
              style={{
                width:36, height:36, borderRadius:'50%', flexShrink:0, border:'none', cursor:'pointer',
                background: recording ? 'rgba(224,86,86,0.8)' : 'rgba(255,255,255,0.08)',
                display:'flex', alignItems:'center', justifyContent:'center',
                boxShadow: recording ? '0 0 0 4px rgba(224,86,86,0.25)' : 'none',
                transition:'all 0.2s',
              }}>
              {recording
                ? <span style={{ width:10, height:10, background:'#fff', borderRadius:2 }}/>
                : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" y1="19" x2="12" y2="23"/>
                    <line x1="8" y1="23" x2="16" y2="23"/>
                  </svg>
              }
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
              placeholder={recording ? '🎤 Listening…' : 'Ask me anything…'}
              style={{ flex:1, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:22, padding:'9px 14px', color:'#fff', fontSize:13, outline:'none' }}
            />
            <button onClick={() => sendMessage(input)} disabled={!input.trim() || loading}
              style={{ width:36, height:36, borderRadius:'50%', flexShrink:0, border:'none', cursor: input.trim() ? 'pointer' : 'default', background: input.trim() ? 'linear-gradient(135deg,#1a5fbf,#2d7dd9)' : 'rgba(255,255,255,0.07)', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.2s' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22,2 15,22 11,13 2,9"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
