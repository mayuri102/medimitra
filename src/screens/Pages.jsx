import { useState } from 'react'
import { ArrowLeft, Plus, Share2, Mic, ClipboardList, Phone, Bell, QrCode, Type, Globe, Server, Volume2, Trash2, Check, Users, MapPin } from 'lucide-react'
import { useApp } from '../store'
import { doctors, labReports, prescriptions, careCircle, patient } from '../data'
import { Avatar, Sheet, Toggle } from '../components/ui'
import { AppointmentCard, AppointmentsList, LabReportCard, PrescriptionCard, QueueCard, EmergencyCard } from '../components/InfoCards'
import { LocationChip } from './Home'
import { getGatewayUrl } from '../ai'

function Header({ title, sub, right }) {
  const { back, canBack } = useApp()
  return (
    <div className="top" style={{ marginBottom: 'var(--space-lg)' }}>
      <div className="row grow">
        {canBack && <button type="button" className="icon-btn" onClick={back} aria-label="Back"><ArrowLeft size={20} /></button>}
        <div className="grow"><h1 className="page-title">{title}</h1>{sub && <div className="faint">{sub}</div>}</div>
      </div>
      {right}
    </div>
  )
}

/* ---------------- Visits ---------------- */
export function Visits() {
  const { go } = useApp()
  return (
    <div className="page">
      <Header title="My visits" sub="Upcoming and past appointments" right={<button type="button" className="btn primary" onClick={() => go('doctors')}><Plus size={18} /> Book</button>} />
      <AppointmentsList />
    </div>
  )
}

const SYMPTOMS = ['Tingling feet', 'Tiredness', 'Dizziness', 'Headache', 'Poor sleep', 'Swelling', 'Blurred vision', 'Chest discomfort']

export function VisitDetail({ id }) {
  const { appts, cancelAppt, back, notify, openAssistant } = useApp()
  const a = appts.find(x => x.id === id)
  const [picked, setPicked] = useState(['Tingling feet'])
  const [notes, setNotes] = useState('')
  const [shared, setShared] = useState(false)
  const [confirm, setConfirm] = useState(false)
  if (!a) return <div className="page"><Header title="Visit not found" /></div>
  const doc = doctors.find(d => d.id === a.doctorId)
  const upcoming = a.status === 'upcoming'
  return (
    <div className="page">
      <Header title={upcoming ? 'Upcoming visit' : 'Visit summary'} sub={doc.name} />
      <div className="grid two start">
        <div className="stack-lg">
          <div className="panel"><AppointmentCard appt={a} /></div>
          {a.queue && <div className="panel"><QueueCard appt={a} /></div>}
          {upcoming && (confirm
            ? <div className="tint red col"><b>Cancel this visit?</b><div className="btn-row"><button type="button" className="btn ghost" onClick={() => setConfirm(false)}>Keep it</button><button type="button" className="btn red" onClick={() => { cancelAppt(a.id); notify('Appointment cancelled'); back() }}>Cancel visit</button></div></div>
            : <button type="button" className="btn ghost" onClick={() => setConfirm(true)}><Trash2 size={18} /> Cancel visit</button>)}
        </div>
        {upcoming ? (
          <div className="panel col" style={{ gap: 'var(--space-md)' }}>
            <div className="row"><ClipboardList size={20} /><h2 style={{ fontSize: 'var(--text-lg)' }}>Prepare for the doctor</h2></div>
            <p className="muted">Doctors get only a few minutes. Tell them what changed and we send a one-page summary with your reports before you walk in.</p>
            <div className="tiny faint">Since your last visit, have you had</div>
            <div className="row wrap" style={{ gap: 'var(--space-xs)' }}>
              {SYMPTOMS.map(s => <button type="button" key={s} className={`chip sm ${picked.includes(s) ? 'on' : ''}`} aria-pressed={picked.includes(s)} onClick={() => setPicked(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s])}>{s}</button>)}
            </div>
            <label className="lbl">Questions for the doctor<textarea className="field" name="questions" placeholder="Type, or press Say it" value={notes} onChange={e => setNotes(e.target.value)} /></label>
            <div className="btn-row">
              <button type="button" className="btn ghost" onClick={() => openAssistant('What should I ask my doctor at the next visit?')}><Mic size={18} /> Say it</button>
              <button type="button" className="btn primary" onClick={() => { setShared(true); notify(`Summary sent to ${doc.name}`) }}>{shared ? <><Check size={18} /> Sent</> : <><Share2 size={18} /> Send to doctor</>}</button>
            </div>
            <div className="sub col" style={{ gap: 'var(--space-2xs)' }}>
              <div className="tiny faint">What the doctor sees</div>
              <div className="small"><b>{patient.name}</b>, {patient.age}{patient.gender[0]}. {patient.conditions.join(', ')}. Allergy: {patient.allergies.join(', ')}</div>
              <div className="small"><b>New since last visit:</b> {picked.join(', ') || 'nothing reported'}{notes && <>. “{notes}”</>}</div>
              <div className="small"><b>Medicines taken on time (30 days):</b> 91%. <b>Home sugar:</b> 140 average. <b>BP:</b> 140/88 average</div>
              <div className="small"><b>Latest labs:</b> {labReports.slice(0, 4).map(l => `${l.short} ${l.history.at(-1)[1]}`).join(', ')}</div>
            </div>
          </div>
        ) : (
          <div className="panel col">
            <h2 style={{ fontSize: 'var(--text-lg)' }}>Prescription from this visit</h2>
            <PrescriptionCard id={prescriptions.find(p => p.doctorId === a.doctorId)?.id || 'rx1'} showOriginal={false} />
          </div>
        )}
      </div>
    </div>
  )
}

export function ReportDetail({ id }) {
  const { openAssistant } = useApp()
  const r = labReports.find(l => l.id === id)
  return (
    <div className="page">
      <Header title="Test report" sub={r?.lab} right={<button type="button" className="btn primary" onClick={() => openAssistant(`Explain my ${r.short} report`)}><Mic size={18} /> Explain</button>} />
      <div className="panel" style={{ maxWidth: 720 }}><LabReportCard id={id} /></div>
    </div>
  )
}

export function RxDetail({ id }) {
  const { notify } = useApp()
  return (
    <div className="page">
      <Header title="Prescription" right={<button type="button" className="btn ghost" onClick={() => notify('Share link copied, valid for 24 hours')}><Share2 size={18} /> Share</button>} />
      <div className="panel" style={{ maxWidth: 720 }}><PrescriptionCard id={id} /></div>
    </div>
  )
}

/* ---------------- Family & SOS ---------------- */
export function Family() {
  const { notify, settings, setSettings } = useApp()
  const [qr, setQr] = useState(false)
  const today = (new Date().getDay() + 6) % 7
  return (
    <div className="page">
      <Header title="Family and emergency" sub="People who help look after you" />
      <div className="grid two start">
        <div className="stack-lg">
          <EmergencyCard />
          <button type="button" className="list-item" onClick={() => setQr(true)}>
            <span className="icon-btn night"><QrCode size={22} /></span>
            <span className="grow"><span className="bold" style={{ display: 'block' }}>Lock-screen QR for paramedics</span><span className="faint">Paramedics see allergies and medicines even when the phone is locked</span></span>
          </button>
        </div>
        <div className="stack-lg">
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Care circle</h2>
          {careCircle.map(c => (
            <div key={c.id} className="list-item">
              <Avatar name={c.name} tone={c.tone} size={48} />
              <div className="grow">
                <div className="row" style={{ gap: 'var(--space-xs)' }}><span className="bold">{c.name}</span>{c.primary && <span className="pill blue">Primary</span>}</div>
                <div className="faint">{c.relation}</div>
                <div className="tiny muted">Can see: {c.perms.join(', ')}</div>
              </div>
              <a className="icon-btn lime" href={`tel:${c.phone.replace(/\s/g, '')}`} aria-label={`Call ${c.name}`}><Phone size={18} /></a>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => notify('Invite link sent on WhatsApp')}><Plus size={18} /> Invite family member</button>
          <div className="panel col">
            <div className="row between"><div className="row"><Bell size={18} /><b>Tell family if I miss a dose</b></div><Toggle on={settings.familyAlerts} onChange={v => setSettings({ familyAlerts: v })} label="Tell family if I miss a dose" /></div>
            <p className="faint">If a medicine is not marked taken within an hour, Neha gets a gentle message, so you are not nagged.</p>
          </div>
          <div className="panel col">
            <div className="tiny faint">This week, as Neha sees it</div>
            <div className="week">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
                const missed = i === today - 2, future = i > today
                return <div key={i}><span className={missed ? 'miss' : future ? '' : 'ok'}>{missed ? '!' : future ? '' : <Check size={16} />}</span><div className="tiny faint">{d}</div></div>
              })}
            </div>
          </div>
        </div>
      </div>
      {qr && (
        <Sheet onClose={() => setQr(false)} title="Emergency QR">
          <div className="col" style={{ alignItems: 'center' }}>
            <QR />
            <p className="muted center">Set this as your lock-screen wallpaper. Anyone scanning it sees your blood group, allergies, medicines and family contacts, nothing else.</p>
            <button type="button" className="btn primary block" onClick={() => { notify('Saved to gallery'); setQr(false) }}>Save as wallpaper</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

function QR() {
  const n = 25, cells = []
  let seed = 7
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const finder = (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8)
    if (finder) { const fx = x > n - 8 ? x - (n - 7) : x, fy = y > n - 8 ? y - (n - 7) : y; if (fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)) cells.push([x, y]) }
    else if (rnd() > 0.52) cells.push([x, y])
  }
  return <svg className="qr" width="210" height="210" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label="Emergency QR code">{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)}</svg>
}

/* ---------------- Settings ---------------- */
export function Settings() {
  const { settings, setSettings, notify } = useApp()
  const [gw, setGw] = useState(getGatewayUrl())
  const [status, setStatus] = useState('')
  async function test() {
    setStatus('Checking')
    try { const r = await fetch(`${gw.replace(/\/$/, '')}/api/health`); const j = await r.json(); setStatus(j.providers?.length ? `Connected. AI: ${j.providers.join(', then ')}. Maps: ${j.places === 'google' ? 'Google' : 'OpenStreetMap'}` : 'Connected, but no AI key is set on the gateway') }
    catch { setStatus('Could not reach the gateway. Offline answers will be used.') }
  }
  const Row = ({ icon: I, title, sub, children }) => (
    <div className="list-item"><span className="icon-btn sm blue"><I size={18} /></span><div className="grow"><div className="bold">{title}</div>{sub && <div className="faint">{sub}</div>}</div>{children}</div>
  )
  return (
    <div className="page">
      <Header title="Settings" sub={`${patient.name}, ABHA ${patient.abha}`} />
      <div className="col" style={{ maxWidth: 680 }}>
        <Row icon={MapPin} title="My location" sub="Doctors and hospitals are searched here"><LocationChip /></Row>
        <Row icon={Type} title="Large text" sub="Bigger text and buttons"><Toggle on={settings.easy} onChange={v => setSettings({ easy: v })} label="Large text" /></Row>
        <Row icon={Volume2} title="Mitra speaks answers aloud"><Toggle on={settings.speakReplies} onChange={v => setSettings({ speakReplies: v })} label="Speak answers aloud" /></Row>
        <Row icon={Globe} title="Language" sub="For voice and answers">
          <select className="field" style={{ width: 140 }} name="lang" value={settings.lang} onChange={e => setSettings({ lang: e.target.value })} aria-label="Language">
            <option value="en-IN">English</option><option value="hi-IN">हिंदी</option><option value="kn-IN">ಕನ್ನಡ</option><option value="ta-IN">தமிழ்</option><option value="te-IN">తెలుగు</option><option value="mr-IN">मराठी</option>
          </select>
        </Row>
        <Row icon={Users} title="Doctor can see my records" sub="Only during an active appointment"><Toggle on label="Doctor can see my records" onChange={() => notify('Access is limited to appointment time')} /></Row>
        <div className="panel col">
          <div className="row"><Server size={18} /><b>AI and map gateway</b></div>
          <p className="faint">Leave empty on the website. In the Android app, enter the gateway address, for example http://192.168.1.5:8787</p>
          <form className="row" onSubmit={e => { e.preventDefault(); localStorage.setItem('mm_gateway', gw.trim()); test() }}>
            <input className="field grow" name="gateway" inputMode="url" autoComplete="url" value={gw} onChange={e => setGw(e.target.value)} placeholder="Same as this website" aria-label="Gateway address" />
            <button type="submit" className="btn night">Save and test</button>
          </form>
          {status && <div className="small muted" aria-live="polite">{status}</div>}
        </div>
        <button type="button" className="btn ghost" onClick={() => { localStorage.clear(); location.reload() }}>Reset demo data</button>
      </div>
    </div>
  )
}
