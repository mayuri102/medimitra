import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronsRight, CalendarPlus, Star, Languages, MapPin, Video, ChevronRight } from 'lucide-react'
import { useApp } from '../store'
import { doctors, specialties, careCircle } from '../data'
import { Avatar, Sheet, fmtDate } from '../components/ui'
import { NearbyResults } from '../components/Places'
import { LocationChip, DoctorSearch, SPEC_ICONS } from './Home'

export function DoctorsPage() {
  const { back, canBack, search, setSearch, settings, go } = useApp()
  const demo = doctors.filter(d => !search || (d.name + d.spec + d.specId).toLowerCase().includes(search.toLowerCase()))
  return (
    <div className="page">
      <div className="top">
        <div className="row">{canBack && <button type="button" className="icon-btn" onClick={back} aria-label="Back"><ArrowLeft size={20} /></button>}<h1 className="page-title">Find a doctor</h1></div>
        <LocationChip />
      </div>
      <div className="col" style={{ margin: 'var(--space-lg) 0 var(--space-md)' }}>
        <DoctorSearch key={search} />
        <div className="chips">
          <button type="button" className={`chip ${!search ? 'on' : ''}`} onClick={() => setSearch('')}>All</button>
          {specialties.map(s => { const I = SPEC_ICONS[s.icon]; return <button type="button" key={s.id} className={`chip ${search === s.q ? 'on' : ''}`} onClick={() => setSearch(s.q)}>{I && <I size={18} />}{s.label}</button> })}
        </div>
      </div>

      <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-sm)' }}>{search ? `“${search}” in ${settings.location.city}` : `Hospitals and clinics in ${settings.location.city}`}</h2>
      <NearbyResults q={search} />

      {demo.length > 0 && (
        <section>
          <div className="section-h"><h2>Book inside the app</h2><span className="faint">Demo doctors</span></div>
          <div className="grid two">
            {demo.map(d => (
              <button type="button" key={d.id} className="doc-row" onClick={() => go(`doctor:${d.id}`)}>
                <Avatar name={d.name} tone={d.tone} size={52} />
                <span className="grow"><span className="bold" style={{ display: 'block' }}>{d.name}</span><span className="faint">{d.spec}. Next: {d.next}</span></span>
                <span className="bold num">₹{d.fee}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function SlideToBook({ onDone, disabled }) {
  const ref = useRef(null)
  const [x, setX] = useState(0)
  const drag = useRef(null)
  const max = () => (ref.current?.offsetWidth || 300) - 64
  const onDown = e => { if (disabled) return; drag.current = e.clientX - x; e.currentTarget.setPointerCapture(e.pointerId) }
  const onMove = e => { if (drag.current == null) return; setX(Math.min(max(), Math.max(0, e.clientX - drag.current))) }
  const onUp = () => { if (drag.current == null) return; drag.current = null; if (x > max() * 0.8) { setX(max()); onDone() } else setX(0) }
  return (
    <div className="slide" ref={ref} aria-disabled={disabled}>
      <div className="lbl">{disabled ? 'Pick a time first' : 'Slide to book'} <ChevronsRight size={20} aria-hidden="true" /></div>
      <button type="button" className="knob" style={{ transform: `translateX(${x}px)`, transition: drag.current ? 'none' : 'transform var(--dur-short) var(--ease-out)' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onClick={e => { if (e.detail === 0 && !disabled) onDone() }} disabled={disabled} aria-label="Book now">
        <CalendarPlus size={22} />
      </button>
    </div>
  )
}

const label12 = t => { const h = +t.slice(0, 2); return `${h > 12 ? h - 12 : h}:${t.slice(3)} ${h >= 12 ? 'pm' : 'am'}` }

export function DoctorDetail({ id }) {
  const { back, addAppt, notify, tab } = useApp()
  const d = doctors.find(x => x.id === id) || doctors[0]
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() + i); return x }), [])
  const [day, setDay] = useState(0)
  const [time, setTime] = useState(null)
  const [mode, setMode] = useState('clinic')
  const [forWhom, setForWhom] = useState('me')
  const [done, setDone] = useState(null)
  const times = ['09:30', '10:00', '11:00', '12:00', '16:30', '17:30', '18:00', '19:00']
  const busy = t => (t.charCodeAt(1) + day + d.id.charCodeAt(1)) % 4 === 0
  const past = t => day === 0 && Number(t.slice(0, 2)) <= new Date().getHours()

  function book() {
    const when = new Date(days[day]); when.setHours(+time.slice(0, 2), +time.slice(3), 0, 0)
    const appt = { id: 'a' + Date.now(), doctorId: d.id, when: when.toISOString(), status: 'upcoming', type: mode === 'video' ? 'Video' : 'In clinic', reason: 'New consultation', prep: ['Your reports are already in MediLocker', 'Arrive 10 minutes early'] }
    addAppt(appt); setDone(appt)
  }

  return (
    <div className="page">
      <div className="top" style={{ marginBottom: 'var(--space-lg)' }}>
        <button type="button" className="icon-btn" onClick={back} aria-label="Back"><ArrowLeft size={20} /></button>
        <span className="pill"><Star size={13} /> {d.rating}</span>
      </div>
      <div className="grid two start">
        <div className="stack-lg">
          <div className="panel pad-lg stack-lg">
            <div className="doc-hero">
              <Avatar name={d.name} tone={d.tone} size={88} />
              <div className="grow"><h1 className="page-title">{d.name}</h1><div className="muted">{d.spec}</div></div>
            </div>
            <div className="facts">
              <div><b>{d.patients}+</b><span className="tiny faint">Patients</span></div>
              <div><b>{d.exp} yrs</b><span className="tiny faint">Experience</span></div>
              <div><b>₹{d.fee}</b><span className="tiny faint">Fee, nothing hidden</span></div>
            </div>
            <p className="muted">{d.about}</p>
            <div className="row small"><MapPin size={16} className="muted" /> {d.hospital}</div>
            <div className="row small"><Languages size={16} className="muted" /> Speaks {d.langs.join(', ')}</div>
          </div>
        </div>

        <div className="stack-lg">
          <div className="seg" role="group" aria-label="Visit type">
            <button type="button" className={mode === 'clinic' ? 'on' : ''} aria-pressed={mode === 'clinic'} onClick={() => setMode('clinic')}><MapPin size={16} /> In clinic</button>
            <button type="button" className={mode === 'video' ? 'on' : ''} aria-pressed={mode === 'video'} disabled={!d.video} onClick={() => setMode('video')}><Video size={16} /> Video</button>
          </div>
          <div>
            <h3 style={{ marginBottom: 'var(--space-xs)' }}>Select date</h3>
            <div className="dates">
              {days.map((x, i) => (
                <button type="button" key={i} className={`date ${day === i ? 'on' : ''}`} aria-pressed={day === i} onClick={() => { setDay(i); setTime(null) }}>
                  <b className="num">{x.getDate()}</b><span className="tiny faint">{x.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 style={{ marginBottom: 'var(--space-xs)' }}>Select time</h3>
            <div className="chips" style={{ flexWrap: 'wrap' }}>
              {times.map(t => <button type="button" key={t} className={`slot ${time === t ? 'on' : ''}`} aria-pressed={time === t} disabled={busy(t) || past(t)} onClick={() => setTime(t)}>{label12(t)}</button>)}
            </div>
          </div>
          <div>
            <h3 style={{ marginBottom: 'var(--space-xs)' }}>Booking for</h3>
            <div className="chips">
              <button type="button" className={`chip ${forWhom === 'me' ? 'on' : ''}`} onClick={() => setForWhom('me')}>Myself</button>
              <button type="button" className={`chip ${forWhom === 'family' ? 'on' : ''}`} onClick={() => setForWhom('family')}>Tell {careCircle[0].name.split(' ')[0]} too</button>
            </div>
          </div>
          <SlideToBook disabled={!time} onDone={book} />
        </div>
      </div>

      {done && (
        <Sheet onClose={() => { setDone(null); tab('visits') }} title="Appointment booked">
          <div className="col">
            <p className="muted">{d.name}, {fmtDate(done.when, { weekday: 'long', day: 'numeric', month: 'long' })} at {label12(time)}.</p>
            <p className="muted">₹{d.fee} payable at the clinic. {forWhom === 'family' ? `${careCircle[0].name.split(' ')[0]} has been told.` : 'We will remind you a day before and 2 hours before.'}</p>
            <button type="button" className="btn primary block" onClick={() => { notify('Added to your calendar'); setDone(null); tab('visits') }}>View my visits</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
