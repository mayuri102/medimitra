import { useRef, useState } from 'react'
import { Bell, Mic, HeartPulse, Droplet, ShieldAlert, Stethoscope, Bone, Eye, Brain, Smile, Baby, Search, MapPin, ChevronDown, ArrowRight, X, Clock, Sparkles } from 'lucide-react'
import { useApp } from '../store'
import { patient } from '../data'
import { Avatar } from '../components/ui'
import { LocationSheet } from '../components/Places'

export const SPEC_ICONS = { Stethoscope, HeartPulse, Droplet, Bone, Eye, Brain, Smile, Baby }

const HISTORY_KEY = 'medimitra_search_history'
const MAX_HISTORY = 8
const STARTER_SUGGESTIONS = [
  'What did my sugar report say?',
  'My evening medicines',
  'Find a cardiologist nearby',
  'Explain my prescription',
]

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter(item => typeof item === 'string' && item.trim()).slice(0, MAX_HISTORY)
      : []
  } catch {
    return []
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors
  }
}

export function LocationChip() {
  const { settings } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="loc" onClick={() => setOpen(true)} aria-label={`Location: ${settings.location.city}. Change`}>
        <MapPin size={16} /> {settings.location.city} <ChevronDown size={16} />
      </button>
      {open && <LocationSheet onClose={() => setOpen(false)} />}
    </>
  )
}

export function DoctorSearch({ autoFocus }) {
  const { search, setSearch, route, go } = useApp()
  const [text, setText] = useState(search)
  const submit = e => { e.preventDefault(); setSearch(text.trim()); if (route !== 'doctors') go('doctors') }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <Search size={20} className="muted" aria-hidden="true" />
      <input type="search" name="q" autoComplete="off" enterKeyHint="search" autoFocus={autoFocus} value={text} onChange={e => setText(e.target.value)} placeholder="Doctor, hospital, or problem like heart" aria-label="Search doctors and hospitals" />
      <button type="submit" className="btn primary">Search</button>
    </form>
  )
}

export default function Home() {
  const { go, openAssistant, notify } = useApp()
  const [query, setQuery] = useState('')
  const [searchHistory, setSearchHistory] = useState(loadHistory)
  const inputRef = useRef(null)

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  function recordQuery(raw) {
    const trimmed = raw.trim()
    if (!trimmed) return ''
    setSearchHistory(prev => {
      const next = [trimmed, ...prev.filter(item => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_HISTORY)
      saveHistory(next)
      return next
    })
    return trimmed
  }

  function runQuery(raw) {
    const q = recordQuery(raw)
    if (!q) return
    setQuery('')
    openAssistant(q)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) {
      inputRef.current?.focus()
      return
    }
    runQuery(trimmed)
  }

  function handleVoice() {
    const trimmed = query.trim()
    if (trimmed) {
      runQuery(trimmed)
    } else {
      openAssistant()
    }
  }

  function clearInput() {
    setQuery('')
    inputRef.current?.focus()
  }

  function removeHistoryItem(target) {
    setSearchHistory(prev => {
      const next = prev.filter(item => item !== target)
      saveHistory(next)
      return next
    })
  }

  function clearAllHistory() {
    setSearchHistory([])
    saveHistory([])
  }

  const hasText = query.trim().length > 0

  return (
    <div className="page home-page">
      <div className="top">
        <div className="row">
          <Avatar name={patient.name} tone={4} size={48} />
          <div className="who"><div className="faint">{greet},</div><div className="bold">{patient.first} ji</div></div>
        </div>
        <div className="row" style={{ gap: 'var(--space-xs)' }}>
          <LocationChip />
          <button type="button" className="icon-btn bell" onClick={() => notify('No new notifications')} aria-label="Notifications"><Bell size={20} /></button>
          <button type="button" className="icon-btn red" onClick={() => go('family')} aria-label="Emergency"><ShieldAlert size={20} /></button>
        </div>
      </div>

      <div className="home-stage">
        <div className="home-hero">
          <p className="home-eyebrow">MediMitra · Your health companion</p>
          <h1 className="home-title">How can Mitra help you today?</h1>
        </div>

        <form className="home-search" role="search" onSubmit={handleSubmit}>
          <Search size={22} className="home-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            name="q"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Ask about your medicines, sugar report, or find a doctor..."
            aria-label="Ask about your medicines, sugar report, or find a doctor"
          />
          <div className="home-search-actions">
            {query.length > 0 && (
              <button type="button" className="home-search-clear" onClick={clearInput} aria-label="Clear search" title="Clear">
                <X size={18} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="home-search-mic"
              onClick={handleVoice}
              aria-label="Talk to Mitra"
              title="Talk to Mitra"
            >
              <Mic size={22} aria-hidden="true" />
            </button>
            <button
              type="submit"
              className={`home-search-submit ${hasText ? 'ready' : ''}`}
              aria-label="Ask Mitra"
              title="Search"
            >
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </form>

        <section className="home-history" aria-label={searchHistory.length > 0 ? 'Recent searches' : 'Suggested questions'}>
          {searchHistory.length > 0 ? (
            <>
              <div className="home-history-head">
                <h2 className="home-history-label">Recent searches</h2>
                <button type="button" className="home-history-clear" onClick={clearAllHistory}>Clear all</button>
              </div>
              <ul className="home-history-list">
                {searchHistory.map(item => (
                  <li key={item} className="home-history-item">
                    <button type="button" className="home-history-run" onClick={() => runQuery(item)}>
                      <Clock size={17} className="home-history-icon" aria-hidden="true" />
                      <span className="home-history-text">{item}</span>
                    </button>
                    <button
                      type="button"
                      className="home-history-del"
                      onClick={() => removeHistoryItem(item)}
                      aria-label={`Remove ${item} from recent searches`}
                      title="Remove"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="home-history-head">
                <h2 className="home-history-label">Try asking Mitra</h2>
              </div>
              <div className="home-suggestions">
                {STARTER_SUGGESTIONS.map(item => (
                  <button type="button" key={item} className="home-sugg-btn" onClick={() => runQuery(item)}>
                    <Sparkles size={17} className="home-history-icon" aria-hidden="true" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
