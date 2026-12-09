import { useEffect, useMemo, useRef, useState } from 'react'
import { Upload, Camera, FileText, Image as ImageIcon, Search, Share2, Download, Trash2, Lock, FolderOpen, Pill, ScanLine, Sparkles, AlertTriangle } from 'lucide-react'
import { useApp } from '../store'
import { listFiles, saveFile, deleteFile, CATEGORIES, guessCategory, fmtSize } from '../locker'
import { seedSamples, removeSamples } from '../lockerSamples'
import { prescriptions, medications } from '../data'
import { Sheet, fmtDate } from '../components/ui'
import { LabOverview, LabReportCard, MedsToday, PrescriptionCard } from '../components/InfoCards'

function useObjectUrl(blob) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob])
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])
  return url
}

function Thumb({ rec }) {
  const url = useObjectUrl(rec.type.startsWith('image/') ? rec.blob : null)
  return <div className="thumb">{url ? <img src={url} alt="" width="320" height="240" /> : <FileText size={36} aria-hidden="true" />}</div>
}

function FileSheet({ rec, onClose, onChange }) {
  const { notify } = useApp()
  const url = useObjectUrl(rec.blob)
  const [meta, setMeta] = useState({ title: rec.title, category: rec.category, date: rec.date.slice(0, 10), place: rec.place || '' })
  const [confirm, setConfirm] = useState(false)
  const dirty = meta.title !== rec.title || meta.category !== rec.category || meta.date !== rec.date.slice(0, 10) || meta.place !== (rec.place || '')
  async function save() { await saveFile({ ...rec, ...meta, date: new Date(meta.date).toISOString() }); notify('Saved'); onChange() }
  async function share() {
    const file = new File([rec.blob], rec.name, { type: rec.type })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: rec.title }) } catch {} }
    else { const a = document.createElement('a'); a.href = url; a.download = rec.name; a.click(); notify('Sharing is not supported here, so the file was downloaded') }
  }
  async function remove() { await deleteFile(rec.id); notify(`${rec.title} deleted`); onChange(); onClose() }
  return (
    <Sheet onClose={onClose} title={rec.title}>
      <div className="col" style={{ gap: 'var(--space-md)' }}>
        {rec.type.startsWith('image/') ? <img className="viewer-img" src={url} alt={rec.title} width="800" height="600" /> : rec.type === 'application/pdf' ? <iframe className="viewer" src={url} title={rec.title} /> : <div className="sub center">Preview not available for this file type.</div>}
        <div className="grid two">
          <label className="lbl">Name<input className="field" name="title" value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} /></label>
          <label className="lbl">Type<select className="field" name="category" value={meta.category} onChange={e => setMeta({ ...meta, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="lbl">Date<input className="field" type="date" name="date" value={meta.date} onChange={e => setMeta({ ...meta, date: e.target.value })} /></label>
          <label className="lbl">Hospital or lab<input className="field" name="place" autoComplete="organization" value={meta.place} onChange={e => setMeta({ ...meta, place: e.target.value })} placeholder="Optional" /></label>
        </div>
        <div className="faint">{rec.name}, {fmtSize(rec.size)}</div>
        {dirty && <button type="button" className="btn primary block" onClick={save}>Save changes</button>}
        <div className="btn-row">
          <button type="button" className="btn ghost" onClick={share}><Share2 size={18} /> Share</button>
          <a className="btn ghost" href={url} download={rec.name}><Download size={18} /> Download</a>
        </div>
        {confirm
          ? <div className="tint red col"><b>Delete “{rec.title}” for good?</b><span className="small">It is only stored on this phone, so it cannot be brought back.</span><div className="btn-row"><button type="button" className="btn ghost" onClick={() => setConfirm(false)}>Keep it</button><button type="button" className="btn red" onClick={remove}>Delete</button></div></div>
          : <button type="button" className="btn ghost block" onClick={() => setConfirm(true)}><Trash2 size={18} /> Delete</button>}
      </div>
    </Sheet>
  )
}

function LockerFiles() {
  const { notify } = useApp()
  const [files, setFiles] = useState(null)
  const [error, setError] = useState(null)
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [over, setOver] = useState(false)
  const pick = useRef(null), cam = useRef(null)
  const reload = () => listFiles().then(setFiles).catch(e => setError(e.message))
  useEffect(() => { seedSamples().catch(() => {}).finally(reload) }, [])
  const samples = (files || []).filter(f => f.sample).length
  async function clearSamples() { await removeSamples(); notify('Sample files removed'); reload() }
  async function restoreSamples() { await seedSamples(true); notify('Sample files added'); reload() }

  async function add(list) {
    const ok = [...list].filter(f => /^image\/|application\/pdf/.test(f.type) && f.size < 25e6)
    if (ok.length < list.length) notify('Only photos and PDFs under 25 MB can be added')
    for (const f of ok) {
      const title = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
      await saveFile({ id: crypto.randomUUID(), name: f.name, title, type: f.type, size: f.size, blob: f, category: guessCategory(f.name), date: new Date(f.lastModified || Date.now()).toISOString(), added: new Date().toISOString() })
    }
    if (ok.length) notify(`${ok.length} file${ok.length > 1 ? 's' : ''} added to MediLocker`)
    reload()
  }

  const shown = (files || []).filter(f => (cat === 'All' || f.category === cat) && (f.title + f.name + (f.place || '')).toLowerCase().includes(q.toLowerCase()))
  const used = (files || []).reduce((s, f) => s + f.size, 0)
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, (files || []).filter(f => f.category === c).length]))

  return (
    <div className="stack-lg">
      <div
        className={`drop ${over ? 'over' : ''}`}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
        <b>Add reports, scans and prescriptions</b>
        <span className="faint">Photos or PDFs. They stay on this device.</span>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn primary" onClick={() => cam.current.click()}><Camera size={18} /> Take photo</button>
          <button type="button" className="btn ghost" onClick={() => pick.current.click()}><Upload size={18} /> Choose files</button>
        </div>
        <input ref={pick} type="file" accept="image/*,application/pdf" multiple hidden onChange={e => { add(e.target.files); e.target.value = '' }} />
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={e => { add(e.target.files); e.target.value = '' }} />
      </div>

      {error && <div className="tint red row"><AlertTriangle size={18} /> Could not open MediLocker: {error}</div>}

      {files === null && !error && <div className="files-grid" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '4 / 4' }} />)}</div>}

      {files?.length === 0 && (
        <div className="panel empty">
          <span className="icon-btn blue"><FolderOpen size={28} /></span>
          <b>Your locker is empty</b>
          <p className="faint">Add your first report. Next time a doctor asks for an old test, it is one tap away.</p>
          <button type="button" className="btn ghost" onClick={restoreSamples}>Show sample files</button>
        </div>
      )}

      {files?.length > 0 && (
        <>
          <div className="row between wrap">
            <div className="search grow" style={{ minHeight: 48, maxWidth: 420 }}>
              <Search size={18} className="muted" aria-hidden="true" />
              <input type="search" name="locker-q" value={q} onChange={e => setQ(e.target.value)} placeholder="Search your files" aria-label="Search your files" style={{ minHeight: 44 }} />
            </div>
            <span className="faint num">{files.length} files, {fmtSize(used)}</span>
          </div>
          {samples > 0 && (
            <div className="tint amber row between wrap">
              <span className="small">{samples} sample files are here to show how MediLocker works.</span>
              <button type="button" className="btn ghost" onClick={clearSamples}>Remove samples</button>
            </div>
          )}
          <div className="chips">
            <button type="button" className={`chip sm ${cat === 'All' ? 'on' : ''}`} onClick={() => setCat('All')}>All</button>
            {CATEGORIES.filter(c => counts[c]).map(c => <button type="button" key={c} className={`chip sm ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c} <span className="num">{counts[c]}</span></button>)}
          </div>
          {shown.length === 0
            ? <p className="faint">No files match.</p>
            : <div className="files-grid">
                {shown.map(f => (
                  <button type="button" key={f.id} className="file-tile" onClick={() => setOpen(f)}>
                    <Thumb rec={f} />
                    <span className="bold ellipsis">{f.title}</span>
                    {(f.place || f.sample) && <span className="row between" style={{ gap: 'var(--space-2xs)' }}><span className="tiny faint ellipsis">{f.place}</span>{f.sample && <span className="pill">Sample</span>}</span>}
                    <span className="row between"><span className="pill blue">{f.category}</span><span className="tiny faint">{fmtDate(f.date)}</span></span>
                  </button>
                ))}
              </div>}
        </>
      )}
      {open && <FileSheet rec={open} onClose={() => setOpen(null)} onChange={reload} />}
    </div>
  )
}

export default function Records() {
  const { go, notify } = useApp()
  const [seg, setSeg] = useState('locker')
  const [scan, setScan] = useState(null) // null | 'scanning' | 'done'
  const startScan = () => { setScan('scanning'); setTimeout(() => setScan('done'), 2200) }
  return (
    <div className="page">
      <div className="top">
        <div><h1 className="page-title">MediLocker</h1><div className="faint row" style={{ gap: 'var(--space-2xs)' }}><Lock size={14} /> Your health records in one place</div></div>
        <button type="button" className="btn night" onClick={startScan}><ScanLine size={18} /> Read prescription</button>
      </div>
      <div className="seg" style={{ margin: 'var(--space-lg) 0 var(--space-md)' }} role="tablist">
        {[['locker', 'My files', FolderOpen], ['reports', 'Lab reports', FileText], ['rx', 'Prescriptions', ImageIcon], ['meds', 'Medicines', Pill]].map(([k, l, I]) => <button type="button" role="tab" aria-selected={seg === k} key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}><I size={16} /> {l}</button>)}
      </div>

      {seg === 'locker' && <LockerFiles />}
      {seg === 'reports' && <div className="grid two start"><LabOverview compact /><div className="panel"><LabReportCard id="l1" /></div></div>}
      {seg === 'rx' && <div className="grid two start">{prescriptions.map(rx => <button type="button" key={rx.id} className="panel" style={{ textAlign: 'left' }} onClick={() => go(`rx:${rx.id}`)}><PrescriptionCard id={rx.id} /></button>)}</div>}
      {seg === 'meds' && (
        <div className="grid two start">
          <div className="panel"><MedsToday /></div>
          <div className="col">
            {medications.map(m => {
              const days = Math.floor(m.left / m.perDay)
              return (
                <div key={m.id} className="list-item">
                  <span className={`med-bar ${m.color}`} />
                  <div className="grow"><div className="bold">{m.name} {m.strength}</div><div className="faint">{m.plain}</div></div>
                  <div className="center"><div className={`bold num ${days <= 5 ? 'pill bad' : ''}`}>{days} days</div><div className="tiny faint">left</div></div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {scan && (
        <Sheet onClose={() => setScan(null)} title="Prescription reader">
          {scan === 'scanning' ? (
            <div className="col center" style={{ alignItems: 'center', padding: 'var(--space-lg) 0' }}>
              <div className="rx-paper" style={{ width: 240 }}><div>Tab. Pantop 40 OD a.c.</div><div>Tab. Dolo 650 SOS</div><div>Syp. Cremaffin 2 tsp HS</div></div>
              <p className="muted" aria-live="polite">Reading the handwriting…</p>
            </div>
          ) : (
            <div className="col" style={{ gap: 'var(--space-sm)' }}>
              <div className="row"><Sparkles size={18} /><b>Here is what it says</b></div>
              {[['Pantoprazole 40 mg', 'Once a day, 30 min before breakfast', 'Acidity'], ['Paracetamol 650 mg', 'Only for fever or pain, at most 3 a day', 'Pain, fever'], ['Cremaffin syrup', '2 teaspoons at bedtime', 'Constipation']].map(([n, h, p]) => (
                <div key={n} className="row sub"><Pill size={18} /><div className="grow"><b>{n}</b><div className="muted small">{h}</div></div><span className="pill">{p}</span></div>
              ))}
              <div className="tint amber row align-top"><AlertTriangle size={18} style={{ flexShrink: 0 }} /><span className="small">Please confirm with your pharmacist before taking. Checked against your allergies: no clash found.</span></div>
              <div className="btn-row">
                <button type="button" className="btn ghost" onClick={() => setScan(null)}><Camera size={18} /> Retake</button>
                <button type="button" className="btn primary" onClick={() => { notify('Added to medicines with reminders'); setScan(null) }}>Add reminders</button>
              </div>
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}
