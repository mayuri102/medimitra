import { useEffect } from 'react'
import { Home as HomeI, CalendarDays, FolderLock, UserRound, Mic, Stethoscope, Users, Settings as SettingsI, ArrowRight, Check } from 'lucide-react'
import { AppProvider, useApp } from './store'
import Home from './screens/Home'
import { DoctorsPage, DoctorDetail } from './screens/Doctors'
import Records from './screens/Locker'
import { Visits, VisitDetail, ReportDetail, RxDetail, Family, Settings } from './screens/Pages'
import Assistant from './components/Assistant'

function Screen() {
  const { route } = useApp()
  const [name, id] = route.split(':')
  switch (name) {
    case 'doctors': return <DoctorsPage />
    case 'doctor': return <DoctorDetail id={id} key={id} />
    case 'visits': return <Visits />
    case 'visit': return <VisitDetail id={id} key={id} />
    case 'records': return <Records />
    case 'report': return <ReportDetail id={id} />
    case 'rx': return <RxDetail id={id} />
    case 'family': return <Family />
    case 'settings': return <Settings />
    default: return <Home />
  }
}

const SECTION = { home: 'home', doctors: 'doctors', doctor: 'doctors', visits: 'visits', visit: 'visits', records: 'records', report: 'records', rx: 'records', family: 'family', settings: 'settings' }

function Nav() {
  const { route, tab, openAssistant } = useApp()
  const sec = SECTION[route.split(':')[0]] || 'home'
  const side = [['home', 'Home', HomeI], ['doctors', 'Find doctor', Stethoscope], ['visits', 'My visits', CalendarDays], ['records', 'MediLocker', FolderLock], ['family', 'Family and SOS', Users], ['settings', 'Settings', SettingsI]]
  return (
    <>
      <aside className="side" aria-label="Main">
        <div className="row brand">
          <img src="./icon.svg" width="36" height="36" alt="" />
          <div><div className="bold">MediMitra</div><div className="tiny faint">Your health, simply</div></div>
        </div>
        <nav className="col" style={{ gap: 'var(--space-2xs)' }}>
          {side.map(([k, l, I]) => <button type="button" key={k} className={`nav ${sec === k ? 'on' : ''}`} aria-current={sec === k ? 'page' : undefined} onClick={() => tab(k)}><I size={20} />{l}</button>)}
        </nav>
        <div className="spacer" />
        <button type="button" className="btn primary lg block" onClick={() => openAssistant()}><Mic size={20} /> Talk to Mitra</button>
      </aside>
      <nav className="tabbar" aria-label="Main">
        <button type="button" className={`tab ${sec === 'home' ? 'on' : ''}`} onClick={() => tab('home')}><HomeI size={22} />Home</button>
        <button type="button" className={`tab ${sec === 'visits' || sec === 'doctors' ? 'on' : ''}`} onClick={() => tab('visits')}><CalendarDays size={22} />Visits</button>
        <button type="button" className="tab-mic" onClick={() => openAssistant()} aria-label="Talk to Mitra"><Mic size={26} /></button>
        <button type="button" className={`tab ${sec === 'records' ? 'on' : ''}`} onClick={() => tab('records')}><FolderLock size={22} />Locker</button>
        <button type="button" className={`tab ${sec === 'family' || sec === 'settings' ? 'on' : ''}`} onClick={() => tab(sec === 'family' ? 'settings' : 'family')}><UserRound size={22} />{sec === 'family' ? 'Settings' : 'Family'}</button>
      </nav>
    </>
  )
}

function Onboarding() {
  const { settings, setSettings } = useApp()
  const langs = [['en-IN', 'English'], ['hi-IN', 'हिंदी'], ['kn-IN', 'ಕನ್ನಡ'], ['ta-IN', 'தமிழ்'], ['te-IN', 'తెలుగు']]
  return (
    <main className="onb">
      <div className="onb-inner">
        <img src="./icon.svg" width="56" height="56" alt="MediMitra" />
        <h1>Your doctor, medicines and reports. Just ask.</h1>
        <p className="lead">Speak in your own language. No typing needed.</p>
        <div className="col">
          <div className="small">Choose your language</div>
          <div className="lang-pick">
            {langs.map(([c, l]) => <button type="button" key={c} className={settings.lang === c ? 'on' : ''} aria-pressed={settings.lang === c} onClick={() => setSettings({ lang: c })}>{settings.lang === c && <Check size={16} />} {l}</button>)}
          </div>
        </div>
        <div className="row wrap">
          <button type="button" className="btn lime lg" onClick={() => setSettings({ onboarded: true })}>Get started <ArrowRight size={20} /></button>
          <button type="button" className="btn ghost lg" onClick={() => setSettings({ onboarded: true, easy: true })}>Use large text</button>
        </div>
      </div>
    </main>
  )
}

function Shell() {
  const { settings, assistant, toast } = useApp()
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])
  if (!settings.onboarded) return <Onboarding />
  return (
    <div className="app">
      <Nav />
      <main className="app-main"><Screen /></main>
      {assistant && <Assistant />}
      {toast && <div className="toast" role="status" key={toast.id}>{toast.msg}</div>}
    </div>
  )
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>
}
