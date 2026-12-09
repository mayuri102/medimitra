import { useState } from 'react'
import { Bell, Mic, HeartPulse, Droplet, Footprints, ShieldAlert, Stethoscope, Bone, Eye, Brain, Smile, Baby, Search, MapPin, ChevronDown, FolderLock, ChevronRight, Laugh, Meh, Thermometer, Frown, SmilePlus } from 'lucide-react'
import { useApp } from '../store'
import { patient, specialties, vitals } from '../data'
import { Avatar, Sparkline, relDay, fmtTime } from '../components/ui'
import { MedsToday, QueueCard } from '../components/InfoCards'
import { NearbyResults, LocationSheet } from '../components/Places'

export const SPEC_ICONS = { Stethoscope, HeartPulse, Droplet, Bone, Eye, Brain, Smile, Baby }
const FEELINGS = [[Laugh, 'Great'], [SmilePlus, 'Okay'], [Meh, 'Tired'], [Thermometer, 'Unwell'], [Frown, 'Pain']]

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
  const { go, openAssistant, appts, feeling, setFeeling, notify, setSearch, settings } = useApp()
  const next = appts.filter(a => a.status === 'upcoming').sort((a, b) => a.when.localeCompare(b.when))[0]
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const spec = q => { setSearch(q); go('doctors') }

  return (
    <div className="page">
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

      <h1 className="hello">How are you feeling today?</h1>

      <div className="home-grid">
        <div className="stack-lg">
          <button type="button" className="ask" onClick={() => openAssistant()}>
            <span className="mic"><Mic size={26} /></span>
            <span className="grow">
              <h3>Talk to Mitra</h3>
              <p>Press and speak. “What did my sugar report say?”</p>
            </span>
          </button>

          <div className="feel" role="group" aria-label="How are you feeling">
            {FEELINGS.map(([I, l]) => (
              <button type="button" key={l} className={feeling === l ? 'on' : ''} aria-pressed={feeling === l} onClick={() => {
                setFeeling(l)
                if (l === 'Unwell' || l === 'Pain') openAssistant(`I am feeling ${l.toLowerCase()} today`)
                else notify('Noted in your health diary')
              }}><I size={26} />{l}</button>
            ))}
          </div>

          {next?.queue && relDay(next.when) === 'Today' && (
            <section className="panel">
              <div className="row between" style={{ marginBottom: 'var(--space-sm)' }}><h2 style={{ fontSize: 'var(--text-lg)' }}>Today, {fmtTime(next.when)}</h2><button type="button" className="link" onClick={() => go(`visit:${next.id}`)}>Details</button></div>
              <QueueCard appt={next} />
            </section>
          )}

          <section>
            <div className="section-h"><h2>Find a doctor in {settings.location.city}</h2><button type="button" className="link" onClick={() => spec('')}>See all</button></div>
            <div className="col">
              <DoctorSearch />
              <div className="chips">
                {specialties.map(s => { const I = SPEC_ICONS[s.icon]; return <button type="button" key={s.id} className="chip" onClick={() => spec(s.q)}>{I && <I size={18} />}{s.label}</button> })}
              </div>
              <NearbyResults q="" limit={3} layout="col" />
            </div>
          </section>
        </div>

        <div className="stack-lg">
          <div className="stats">
            <div className="stat panel"><HeartPulse size={18} className="muted" /><div className="v">{vitals.bp.value}</div><div className="tiny faint">BP</div><Sparkline data={vitals.bp.history} w={80} h={26} tone="red" /></div>
            <div className="stat panel"><Droplet size={18} className="muted" /><div className="v">{vitals.sugar.value}</div><div className="tiny faint">Sugar mg/dL</div><Sparkline data={vitals.sugar.history} w={80} h={26} /></div>
            <div className="stat panel"><Footprints size={18} className="muted" /><div className="v">{(vitals.steps.value / 1000).toFixed(1)}k</div><div className="tiny faint">of 6k steps</div>
              <div className="bar"><i style={{ transform: `scaleX(${vitals.steps.value / vitals.steps.goal})` }} /></div></div>
          </div>
          <section className="panel"><MedsToday /></section>
          <button type="button" className="list-item" onClick={() => go('records')}>
            <span className="icon-btn blue"><FolderLock size={22} /></span>
            <span className="grow"><span className="bold" style={{ display: 'block' }}>MediLocker</span><span className="faint">Every report, scan and prescription in one safe place</span></span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
