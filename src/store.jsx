import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { doseLogSeed, appointments as seedAppts } from './data'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const load = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback } catch { return fallback } }
const todayKey = () => new Date().toISOString().slice(0, 10)

export function AppProvider({ children }) {
  const [route, setRoute] = useState('home')
  const [search, setSearch] = useState('')
  const [history, setHistory] = useState([])
  const [settings, setSettings] = useState(() => ({ lang: 'en-IN', easy: false, onboarded: false, speakReplies: true, familyAlerts: true, location: { city: 'Bidar' }, ...load('mm_settings', {}) }))
  const [doses, setDoses] = useState(() => { const s = load('mm_doses', null); return s?.day === todayKey() ? s.log : doseLogSeed })
  const [appts, setAppts] = useState(() => load('mm_appts', seedAppts))
  const [toast, setToast] = useState(null)
  const [assistant, setAssistant] = useState(null) // null | { prompt?: string }
  const [feeling, setFeeling] = useState(null)

  useEffect(() => { localStorage.setItem('mm_settings', JSON.stringify(settings)); document.documentElement.classList.toggle('easy', settings.easy) }, [settings])
  useEffect(() => { localStorage.setItem('mm_doses', JSON.stringify({ day: todayKey(), log: doses })) }, [doses])
  useEffect(() => { localStorage.setItem('mm_appts', JSON.stringify(appts)) }, [appts])

  const go = useCallback((r) => { setHistory(h => [...h, route]); setRoute(r); document.querySelector('.app-main')?.scrollTo({ top: 0 }) }, [route])
  const tab = useCallback((r) => { setHistory([]); setRoute(r); document.querySelector('.app-main')?.scrollTo({ top: 0 }) }, [])
  const back = useCallback(() => { setHistory(h => { const n = [...h]; setRoute(n.pop() || 'home'); return n }) }, [])
  const notify = useCallback((msg) => { setToast({ msg, id: Date.now() }); setTimeout(() => setToast(t => (t && Date.now() - t.id > 2400 ? null : t)), 2600) }, [])

  const value = useMemo(() => ({
    route, go, tab, back, canBack: history.length > 0,
    settings, setSettings: patch => setSettings(s => ({ ...s, ...patch })),
    doses, toggleDose: k => setDoses(d => ({ ...d, [k]: !d[k] })),
    appts, addAppt: a => setAppts(list => [...list, a]), cancelAppt: id => setAppts(list => list.filter(a => a.id !== id)),
    toast, notify, assistant, openAssistant: (prompt) => setAssistant({ prompt }), closeAssistant: () => setAssistant(null),
    feeling, setFeeling, search, setSearch,
  }), [route, go, tab, back, history.length, settings, doses, appts, toast, notify, assistant, feeling, search])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
