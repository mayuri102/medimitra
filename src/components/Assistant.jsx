import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, PhoneOff, Keyboard, Send, Volume2, VolumeX, Square } from 'lucide-react'
import { useApp } from '../store'
import { askAI } from '../ai'
import { listen, speak, stopListening, stopSpeaking, voiceSupported } from '../voice'
import { appointments } from '../data'
import { LabReportCard, LabOverview, PrescriptionCard, MedsToday, AppointmentCard, AppointmentsList, QueueCard, DoctorsNearby, EmergencyCard } from './InfoCards'

const LANGS = [['en-IN', 'English'], ['hi-IN', 'हिंदी'], ['kn-IN', 'ಕನ್ನಡ']]
const GREET = { 'en-IN': 'Hi! Ask me anything about your health.', 'hi-IN': 'नमस्ते! अपनी सेहत के बारे में कुछ भी पूछिए।', 'kn-IN': 'ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ.' }

function CardView({ card, appts }) {
  if (!card || card.type === 'none') return null
  const appt = appts.find(a => a.id === card.id) || appts.filter(a => a.status === 'upcoming').sort((a, b) => a.when.localeCompare(b.when))[0]
  switch (card.type) {
    case 'lab_report': return <LabReportCard id={card.id} />
    case 'lab_overview': return <LabOverview />
    case 'prescription': return <PrescriptionCard id={card.id} />
    case 'medications': return <MedsToday />
    case 'appointment': return <AppointmentCard appt={appt} />
    case 'appointments': return <div className="col"><h3>Your visits</h3><AppointmentsList /></div>
    case 'queue': return <QueueCard appt={appt?.queue ? appt : appointments.find(a => a.queue)} />
    case 'doctor':
    case 'doctors': return <DoctorsNearby specId={card.specId} q={card.q} />
    case 'emergency': return <EmergencyCard />
    default: return null
  }
}

export default function Assistant() {
  const { assistant, closeAssistant, settings, setSettings, appts, route } = useApp()
  const lang = settings.lang
  const [phase, setPhase] = useState('idle') // idle | listening | thinking | speaking
  const [heard, setHeard] = useState('')
  const [reply, setReply] = useState(GREET[lang] || GREET['en-IN'])
  const [card, setCard] = useState(null)
  const [sugg, setSugg] = useState(['When is my next appointment?', 'Explain my sugar report', 'Find a heart doctor near me'])
  const [typing, setTyping] = useState(!voiceSupported())
  const [text, setText] = useState('')
  const [provider, setProvider] = useState('')
  const hist = useRef([])
  const alive = useRef(true)
  const routeAtOpen = useRef(route)

  // Close the assistant if the user tapped something inside a card that navigates
  useEffect(() => { if (route !== routeAtOpen.current) closeAssistant() }, [route])

  async function ask(q) {
    q = q.trim(); if (!q) return
    stopSpeaking()
    setHeard(q); setPhase('thinking'); setText('')
    const res = await askAI(q, hist.current, lang)
    if (!alive.current) return
    hist.current.push({ role: 'user', content: q }, { role: 'assistant', content: res.speech })
    setReply(res.speech); setCard(res.card?.type !== 'none' ? res.card : null)
    setSugg(res.suggestions?.length ? res.suggestions : sugg); setProvider(res.provider)
    if (settings.speakReplies) { setPhase('speaking'); await speak(res.speech, lang); if (alive.current) setPhase('idle') }
    else setPhase('idle')
  }

  async function startListening() {
    if (phase === 'listening') { stopListening(); return }
    stopSpeaking(); setHeard(''); setPhase('listening')
    try {
      const said = await listen(lang, setHeard)
      if (!alive.current) return
      if (said) ask(said); else setPhase('idle')
    } catch (e) {
      setPhase('idle'); setReply(e.message.includes('not-allowed') ? 'Please allow microphone access, or tap the keyboard to type.' : e.message); setTyping(true)
    }
  }

  useEffect(() => {
    alive.current = true
    if (assistant?.prompt) ask(assistant.prompt)
    else if (voiceSupported()) startListening()
    return () => { alive.current = false; stopListening(); stopSpeaking() }
  }, [])

  const compact = !!card
  const orbState = phase === 'listening' ? 'listening' : phase === 'thinking' ? 'thinking' : phase === 'speaking' ? 'speaking' : ''

  return (
    <div className={`va ${compact ? 'compact' : ''}`} role="dialog" aria-label="Talk to Mitra">
      <div className="va-inner">
        <div className="row between">
          <div className="seg" role="group" aria-label="Language">
            {LANGS.map(([code, label]) => <button type="button" key={code} className={lang === code ? 'on' : ''} aria-pressed={lang === code} onClick={() => setSettings({ lang: code })}>{label}</button>)}
          </div>
          <button type="button" className="icon-btn" onClick={() => { setSettings({ speakReplies: !settings.speakReplies }); stopSpeaking() }} aria-label="Toggle voice replies">
            {settings.speakReplies ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>

        <div className="va-stage" onClick={() => compact && setCard(null)}>
          <div className={`orb ${orbState}`} aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="grow" aria-live="polite">
            {!compact && <div className="who">Mitra · your health companion</div>}
            {phase === 'listening'
              ? <p className="quote heard">{heard || (compact ? 'Listening…' : 'Listening… speak now')}</p>
              : phase === 'thinking'
                ? <><p className="quote heard">“{heard}”</p><p className="note">Looking at your records…</p></>
                : <p className="quote">“{reply}”</p>}
            {!compact && provider && <p className="note">{provider === 'offline' ? 'Offline mode, answers from this device' : `Answered by ${provider}`}</p>}
          </div>
        </div>

        {compact && <div className="va-card panel"><CardView card={card} appts={appts} /></div>}

        {phase !== 'listening' && phase !== 'thinking' && (
          <div className="sugg">{sugg.map(s => <button type="button" key={s} onClick={() => ask(s)}>{s}</button>)}</div>
        )}

        {typing && (
          <form className="va-type" onSubmit={e => { e.preventDefault(); ask(text) }}>
            <input name="question" autoComplete="off" value={text} onChange={e => setText(e.target.value)} placeholder="Type your question" autoFocus aria-label="Type your question" />
            <button className="icon-btn night" type="submit" aria-label="Send"><Send size={18} /></button>
          </form>
        )}

        <div className="va-controls">
          <button type="button" className="va-btn" onClick={() => setTyping(t => !t)} aria-label="Type instead"><Keyboard size={24} /></button>
          {phase === 'speaking'
            ? <button type="button" className="va-btn main" onClick={() => { stopSpeaking(); setPhase('idle') }} aria-label="Stop speaking"><Square size={26} fill="currentColor" /></button>
            : <button type="button" className={`va-btn main ${phase === 'listening' ? 'live' : ''}`} onClick={startListening} disabled={!voiceSupported()} aria-label="Speak">
                {voiceSupported() ? <Mic size={30} /> : <MicOff size={30} />}
              </button>}
          <button type="button" className="va-btn end" onClick={closeAssistant} aria-label="Close assistant"><PhoneOff size={24} /></button>
        </div>
      </div>
    </div>
  )
}
