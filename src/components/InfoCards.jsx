import { Check, Clock, MapPin, Phone, Pill, ShieldAlert, Droplet, FileText, CalendarDays, Video, Users, AlertTriangle, Footprints, MessageSquareText, Home as HomeI, ChevronRight } from 'lucide-react'
import { doctors, labReports, prescriptions, medications, patient, careCircle, specialties } from '../data'
import { useApp } from '../store'
import { Avatar, RangeBar, StatusPill, TrendChart, Sparkline, fmtDate, fmtTime, relDay } from './ui'
import { NearbyResults } from './Places'

const docOf = id => doctors.find(d => d.id === id)

export function LabReportCard({ id }) {
  const r = labReports.find(l => l.id === id) || labReports[0]
  const [latest, prev] = [r.history.at(-1)[1], r.history.at(-2)?.[1]]
  return (
    <div className="col" style={{ gap: 'var(--space-md)' }}>
      <div className="row between align-top">
        <div>
          <h3 style={{ fontSize: 'var(--text-xl)' }}>{r.name}</h3>
          <div className="faint">{r.lab}, {fmtDate(r.date, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        <StatusPill status={r.status} />
      </div>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div className="big-num">{latest}<span className="faint"> {r.unit}</span></div>
        {prev != null && <span className={`pill ${latest < prev ? 'good' : 'warn'}`}>{latest < prev ? 'Down' : 'Up'} from {prev}</span>}
      </div>
      <RangeBar report={r} />
      <div className="sub"><TrendChart report={r} /></div>
      <div className="tint blue row align-top">
        <MessageSquareText size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <p><b>In simple words: </b>{r.plain}</p>
      </div>
    </div>
  )
}

export function LabOverview({ compact }) {
  const { go } = useApp()
  return (
    <div className="col">
      {!compact && <h3>Latest test results</h3>}
      {labReports.map(r => (
        <button type="button" key={r.id} className="list-item" onClick={() => go(`report:${r.id}`)}>
          <div className="grow">
            <div className="bold ellipsis">{r.name}</div>
            <div className="faint num">{r.history.at(-1)[1]} {r.unit}, normal {r.range[0]} to {r.range[1]}</div>
          </div>
          <Sparkline data={r.history.map(h => h[1])} w={72} h={32} tone={r.status} />
          <StatusPill status={r.status} />
        </button>
      ))}
    </div>
  )
}

export function PrescriptionCard({ id, showOriginal = true }) {
  const rx = prescriptions.find(p => p.id === id) || prescriptions[0]
  const doc = docOf(rx.doctorId)
  return (
    <div className="col" style={{ gap: 'var(--space-md)' }}>
      <div className="row">
        <Avatar name={doc.name} tone={doc.tone} size={44} />
        <div className="grow">
          <h3 style={{ fontSize: 'var(--text-lg)' }}>{rx.title}</h3>
          <div className="faint">{doc.name}, {fmtDate(rx.date, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        <FileText size={22} className="muted" aria-hidden="true" />
      </div>
      {showOriginal && (
        <div className="col" style={{ gap: 'var(--space-2xs)' }}>
          <div className="tiny faint">Doctor wrote</div>
          <div className="rx-paper">{rx.original.split('\n').map((l, i) => <div key={i}>{l}</div>)}</div>
        </div>
      )}
      <div className="tiny faint">What it means</div>
      {rx.items.map((it, i) => (
        <div key={i} className="row sub">
          <span className="icon-btn sm blue"><Pill size={18} /></span>
          <div className="grow"><div className="bold">{it.med}</div><div className="muted small">{it.how}</div></div>
          <span className="pill">{it.days}</span>
        </div>
      ))}
      <div className="tint lime row align-top"><Footprints size={20} style={{ flexShrink: 0 }} /><p><b>Advice: </b>{rx.advice}</p></div>
    </div>
  )
}

export function MedsToday() {
  const { doses, toggleDose, notify } = useApp()
  const slots = medications.flatMap(m => m.times.map(t => ({ m, t, key: `${m.id}-${t}` }))).sort((a, b) => a.t.localeCompare(b.t))
  const taken = slots.filter(s => doses[s.key]).length
  const low = medications.filter(m => m.left / m.perDay <= 5)
  const daysLeft = Math.min(...low.map(m => Math.floor(m.left / m.perDay)))
  return (
    <div className="col">
      <div className="row between">
        <div><h3 style={{ fontSize: 'var(--text-lg)' }}>Today’s medicines</h3><div className="faint">{taken} of {slots.length} doses taken</div></div>
        <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`${taken} of ${slots.length} doses taken`}>
          <circle className="ring-track" cx="28" cy="28" r="23" fill="none" strokeWidth="7" />
          <circle className="ring-fill" cx="28" cy="28" r="23" fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(taken / slots.length) * 144.5} 144.5`} transform="rotate(-90 28 28)" />
          <text className="ring-text" x="28" y="33" textAnchor="middle" fontSize="13" fontWeight="700">{Math.round((taken / slots.length) * 100)}%</text>
        </svg>
      </div>
      {slots.map(({ m, t, key }) => (
        <div key={key} className={`dose ${doses[key] ? 'taken' : ''}`}>
          <span className={`med-bar ${m.color}`} />
          <div className="grow">
            <div className="bold">{m.name} <span className="faint">{m.strength}</span></div>
            <div className="faint"><span className="num">{t}</span>, {m.food.toLowerCase()}. {m.purpose}</div>
          </div>
          <button type="button" className="check" onClick={() => { toggleDose(key); if (!doses[key]) notify(`${m.name} marked as taken`) }} aria-pressed={!!doses[key]} aria-label={`Mark ${m.name} at ${t} as taken`}>{doses[key] && <Check size={22} />}</button>
        </div>
      ))}
      {low.length > 0 && (
        <div className="tint amber col">
          <div className="row align-top"><AlertTriangle size={20} style={{ flexShrink: 0 }} /><span><b>{low.map(m => m.name).join(' and ')}</b> {low.length > 1 ? 'run' : 'runs'} out in {daysLeft} days</span></div>
          <button type="button" className="btn night block" onClick={() => notify('Refill request sent to Neha and the pharmacy')}>Order refill</button>
        </div>
      )}
    </div>
  )
}

export function QueueCard({ appt }) {
  const { notify } = useApp()
  const q = appt.queue, doc = docOf(appt.doctorId)
  const waitMin = (q.token - q.current) * q.avgMins + q.delayMins
  // expected call time = slot + running delay, minus about 25 min travel
  const leaveBy = new Date(Math.max(Date.now(), new Date(appt.when).getTime() + (q.delayMins - 25) * 60000))
  return (
    <div className="col" style={{ gap: 'var(--space-md)' }}>
      <div className="row between wrap">
        <div className="row"><span className="pill night">Live</span><span className="faint">{doc.name}</span></div>
        <span className="pill warn"><Clock size={13} /> {q.delayMins} min late</span>
      </div>
      <div className="queue-head">
        <div><div className="faint">Your token</div><div className="big-num">{q.token}</div></div>
        <div><div className="faint">Now serving</div><div className="big-num blue">{q.current}</div></div>
        <div className="grow" style={{ textAlign: 'right' }}><div className="faint">Wait</div><div className="bold num" style={{ fontSize: 'var(--text-xl)' }}>{waitMin} min</div></div>
      </div>
      <div className="queue-track" aria-hidden="true">{Array.from({ length: q.token }, (_, i) => <span key={i} className={i + 1 < q.current ? 'done' : i + 1 === q.token ? 'you' : ''} />)}</div>
      <div className="tint lime row align-top">
        <HomeI size={20} style={{ flexShrink: 0 }} />
        <div><b>Leave home by {leaveBy.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</b><div className="small">We will remind you 15 minutes before. No need to sit in the waiting room.</div></div>
      </div>
      <div className="row muted small"><MapPin size={16} /> {q.room}</div>
      <div className="btn-row">
        <button type="button" className="btn ghost" onClick={() => notify('Calling the clinic reception')}><Phone size={18} /> Call clinic</button>
        <button type="button" className="btn night" onClick={() => notify('Opening directions')}><MapPin size={18} /> Directions</button>
      </div>
    </div>
  )
}

export function AppointmentCard({ appt }) {
  const { go } = useApp()
  const doc = docOf(appt.doctorId)
  const done = appt.status === 'done'
  return (
    <div className="col" style={{ gap: 'var(--space-md)' }}>
      <div className="row">
        <Avatar name={doc.name} tone={doc.tone} size={52} />
        <div className="grow">
          <div className="bold">{doc.name}</div>
          <div className="faint">{doc.spec}</div>
        </div>
        <span className={`pill ${done ? '' : 'blue'}`}>{done ? 'Completed' : appt.type}</span>
      </div>
      <div className="row wrap" style={{ gap: 'var(--space-xs)' }}>
        <span className="pill"><CalendarDays size={14} /> {relDay(appt.when)}, {fmtDate(appt.when)}</span>
        <span className="pill"><Clock size={14} /> {fmtTime(appt.when)}</span>
        {appt.type === 'Video' && <span className="pill"><Video size={14} /> Video</span>}
      </div>
      <div><span className="faint">Reason: </span>{appt.reason}</div>
      {appt.summary && <div className="tint blue"><b>Doctor’s summary: </b>{appt.summary}</div>}
      {appt.followUp && <div className="tint lime row"><CalendarDays size={18} /> Follow-up due {fmtDate(appt.followUp, { day: 'numeric', month: 'long' })}. We will remind you.</div>}
      {appt.prep && !done && (
        <div className="col" style={{ gap: 'var(--space-xs)' }}>
          <div className="tiny faint">Before you go</div>
          {appt.prep.map((p, i) => <div key={i} className="row align-top"><Check size={18} style={{ flexShrink: 0, color: 'var(--color-green)' }} /> {p}</div>)}
        </div>
      )}
      <button type="button" className="btn ghost" onClick={() => go(`visit:${appt.id}`)}>Open details</button>
    </div>
  )
}

export function AppointmentsList() {
  const { appts, go } = useApp()
  const sorted = [...appts].sort((a, b) => (a.status === b.status ? (a.status === 'upcoming' ? a.when.localeCompare(b.when) : b.when.localeCompare(a.when)) : a.status === 'upcoming' ? -1 : 1))
  return (
    <div className="col">
      {sorted.map(a => {
        const doc = docOf(a.doctorId)
        return (
          <button type="button" key={a.id} className="list-item" onClick={() => go(`visit:${a.id}`)}>
            <div className="date-box"><div className="tiny faint">{fmtDate(a.when, { month: 'short' })}</div><b className="num">{new Date(a.when).getDate()}</b></div>
            <div className="grow">
              <div className="bold ellipsis">{doc.name}</div>
              <div className="faint ellipsis">{a.reason}</div>
            </div>
            <span className={`pill ${a.status === 'upcoming' ? 'blue' : ''}`}>{a.status === 'upcoming' ? relDay(a.when) : 'Done'}</span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

/** Assistant card for "find me a doctor": real places near the patient */
export function DoctorsNearby({ specId, q }) {
  const sq = q || specialties.find(s => s.id === specId)?.q || 'hospital'
  return (
    <div className="col">
      <h3>Doctors near you</h3>
      <NearbyResults q={sq} limit={4} layout="col" />
    </div>
  )
}

export function EmergencyCard() {
  const { notify } = useApp()
  return (
    <div className="col">
      <div className="emergency">
        <div className="row between"><div className="row"><ShieldAlert size={22} /><b>Emergency medical card</b></div><span className="pill"><Droplet size={13} /> {patient.blood}</span></div>
        <div><h3>{patient.name}</h3><div>{patient.age} years. {patient.conditions.join(', ')}</div></div>
        <div className="on-red"><b>Allergic to: </b>{patient.allergies.join(', ')}</div>
        <div><b>Takes: </b>{medications.map(m => `${m.name} ${m.strength}`).join(', ')}</div>
      </div>
      <div className="btn-row">
        <a className="btn red" href="tel:108"><Phone size={18} /> Call 108</a>
        <button type="button" className="btn night" onClick={() => notify(`SOS and live location sent to ${careCircle.map(c => c.name.split(' ')[0]).join(' and ')}`)}><Users size={18} /> Alert family</button>
      </div>
    </div>
  )
}
