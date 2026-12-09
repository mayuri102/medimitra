// Sample MediLocker files for the demo. Drawn on a canvas at first run so the
// locker is not empty; every page carries a "Sample" mark and the record is
// flagged `sample: true` so the user can clear them in one tap.
import { saveFile, listFiles, deleteFile } from './locker'
import { patient } from './data'

const FLAG = 'mm_locker_seeded_v1'
const day = n => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(10, 0, 0, 0); return x }
const fmt = x => x.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

// Paper document colours (these are pictures of paper, not UI colours)
const INK = '#1d2433', MUTED = '#5b6478', RULE = '#d9dde6', PAPER = '#ffffff'
const FONT = '"Plus Jakarta Sans Variable", system-ui, sans-serif'

function sheet(w = 900, h = 1200) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h)
  return [c, g]
}
const text = (g, s, x, y, { size = 24, weight = 400, color = INK, align = 'left' } = {}) => {
  g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y)
}
const line = (g, x1, y1, x2, y2, color = RULE, w = 2) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }

function letterhead(g, w, { org, sub, band, title, date, extra = [] }) {
  g.fillStyle = band; g.fillRect(0, 0, w, 150)
  text(g, org, 60, 72, { size: 38, weight: 700, color: '#fff' })
  text(g, sub, 60, 114, { size: 22, color: '#ffffffcc' })
  text(g, title, 60, 220, { size: 34, weight: 700 })
  const rows = [['Patient', `${patient.name}, ${patient.age} y, ${patient.gender}`], ['Date', fmt(date)], ...extra]
  rows.forEach(([k, v], i) => { text(g, k, 60, 280 + i * 38, { size: 22, color: MUTED }); text(g, v, 230, 280 + i * 38, { size: 22, weight: 600 }) })
  const y = 280 + rows.length * 38 + 10
  line(g, 60, y, w - 60, y)
  return y + 50
}
function stamp(g, w, h) {
  g.save(); g.translate(w - 170, h - 110); g.rotate(-0.18)
  g.strokeStyle = '#d23a3a'; g.lineWidth = 4; g.strokeRect(-110, -34, 220, 68)
  text(g, 'SAMPLE', 0, 14, { size: 36, weight: 800, color: '#d23a3a', align: 'center' })
  g.restore()
}
function table(g, y, w, head, rows, flagCol) {
  const xs = [60, 430, 600, 760]
  head.forEach((h, i) => text(g, h, xs[i], y, { size: 20, weight: 700, color: MUTED }))
  line(g, 60, y + 16, w - 60, y + 16)
  rows.forEach((r, j) => {
    const yy = y + 62 + j * 54
    r.forEach((v, i) => text(g, String(v), xs[i], yy, { size: 23, weight: i === 1 ? 700 : 400, color: i === flagCol && /H|L/.test(r[flagCol]) ? '#d23a3a' : INK }))
    line(g, 60, yy + 20, w - 60, yy + 20, '#eef0f4')
  })
  return y + 62 + rows.length * 54
}
const blob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.86))

const LAB = { org: 'Bidar City Diagnostics', sub: 'Sample lab, for demo only', band: '#2f63e6' }

const DRAW = {
  async labSugar(date) {
    const [c, g] = sheet()
    let y = letterhead(g, 900, { ...LAB, title: 'Diabetes and kidney panel', date, extra: [['Referred by', 'Dr. Ananya Rao']] })
    y = table(g, y, 900, ['Test', 'Result', 'Unit', 'Normal'], [
      ['HbA1c', '7.4 H', '%', '4.0 to 5.7'], ['Fasting sugar', '138 H', 'mg/dL', '70 to 100'], ['LDL cholesterol', '96', 'mg/dL', 'below 100'],
      ['HDL cholesterol', '44', 'mg/dL', 'above 40'], ['Triglycerides', '162 H', 'mg/dL', 'below 150'], ['Creatinine', '1.2', 'mg/dL', '0.7 to 1.3'], ['eGFR', '68', 'mL/min', 'above 60'],
    ], 1)
    text(g, 'Remarks: sugar control improving compared with last report.', 60, y + 60, { size: 22, color: MUTED })
    stamp(g, 900, 1200); return blob(c)
  },
  async labCbc(date) {
    const [c, g] = sheet()
    let y = letterhead(g, 900, { ...LAB, title: 'Complete blood count', date, extra: [['Sample', 'Blood, EDTA']] })
    table(g, y, 900, ['Test', 'Result', 'Unit', 'Normal'], [
      ['Haemoglobin', '12.6 L', 'g/dL', '13.0 to 17.0'], ['Total WBC', '7,400', '/cumm', '4,000 to 11,000'], ['Platelets', '2.4', 'lakh', '1.5 to 4.1'],
      ['RBC count', '4.4', 'mill/cumm', '4.5 to 5.5'], ['MCV', '92', 'fL', '83 to 101'], ['ESR', '18', 'mm/hr', 'below 20'], ['Vitamin B12', '178 L', 'pg/mL', '200 to 900'],
    ], 1)
    stamp(g, 900, 1200); return blob(c)
  },
  async thyroid(date) {
    const [c, g] = sheet()
    let y = letterhead(g, 900, { ...LAB, title: 'Thyroid profile', date })
    y = table(g, y, 900, ['Test', 'Result', 'Unit', 'Normal'], [['T3', '1.1', 'ng/mL', '0.8 to 2.0'], ['T4', '7.9', 'µg/dL', '5.1 to 14.1'], ['TSH', '3.2', 'µIU/mL', '0.27 to 4.2']], 1)
    text(g, 'Impression: thyroid function within normal limits.', 60, y + 60, { size: 22, color: MUTED })
    stamp(g, 900, 1200); return blob(c)
  },
  async xray(date) {
    const [c, g] = sheet(900, 1100)
    g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 900, 1100)
    // a soft chest outline: two lung fields and a spine
    const grad = (x, y, r) => { const gr = g.createRadialGradient(x, y, 10, x, y, r); gr.addColorStop(0, '#4a4f5c'); gr.addColorStop(1, '#0b0d12'); return gr }
    g.fillStyle = grad(300, 520, 260); g.beginPath(); g.ellipse(300, 540, 170, 300, 0.08, 0, Math.PI * 2); g.fill()
    g.fillStyle = grad(600, 520, 260); g.beginPath(); g.ellipse(600, 540, 170, 300, -0.08, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#c9ccd4'; for (let i = 0; i < 12; i++) g.fillRect(434, 160 + i * 66, 32, 50)
    g.strokeStyle = '#8a8f9b'; g.lineWidth = 9
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(450, 280 + i * 75, 330, 60, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke() }
    g.fillStyle = '#9ea3ae'; g.beginPath(); g.ellipse(500, 700, 140, 110, 0.4, 0, Math.PI * 2); g.fill()
    text(g, 'R', 60, 90, { size: 48, weight: 700, color: '#fff' })
    text(g, `Chest PA view. ${fmt(date)}`, 60, 1050, { size: 24, color: '#c9ccd4' })
    stamp(g, 900, 1100); return blob(c)
  },
  async ecg(date) {
    const [c, g] = sheet(1200, 900)
    g.fillStyle = '#fff4f4'; g.fillRect(0, 0, 1200, 900)
    for (let x = 0; x < 1200; x += 15) line(g, x, 120, x, 900, x % 75 ? '#f6caca' : '#eb9a9a', x % 75 ? 1 : 2)
    for (let y = 120; y < 900; y += 15) line(g, 0, y, 1200, y, (y - 120) % 75 ? '#f6caca' : '#eb9a9a', (y - 120) % 75 ? 1 : 2)
    text(g, '12 lead ECG', 40, 50, { size: 30, weight: 700 })
    text(g, `${patient.name}, ${fmt(date)}. Rate 78 bpm, sinus rhythm`, 40, 92, { size: 22, color: MUTED })
    g.strokeStyle = '#1d2433'; g.lineWidth = 2.5
    for (let row = 0; row < 4; row++) {
      const base = 240 + row * 180
      g.beginPath(); g.moveTo(0, base)
      for (let x = 0; x < 1200; x += 3) {
        const p = x % 230
        let y = base
        if (p > 30 && p < 55) y -= Math.sin((p - 30) / 25 * Math.PI) * 12
        else if (p > 75 && p < 80) y += 10
        else if (p >= 80 && p < 90) y -= (p - 80) * 9
        else if (p >= 90 && p < 100) y -= (100 - p) * 9 - 15
        else if (p > 130 && p < 175) y -= Math.sin((p - 130) / 45 * Math.PI) * 22
        g.lineTo(x, y)
      }
      g.stroke()
    }
    stamp(g, 1200, 900); return blob(c)
  },
  async rx(date) {
    const [c, g] = sheet()
    g.fillStyle = '#0f8a5f'; g.fillRect(0, 0, 900, 12)
    text(g, 'Dr. Vikram Shetty', 60, 90, { size: 36, weight: 700 })
    text(g, 'MD, DM Cardiology. MediMitra partner clinic (demo)', 60, 130, { size: 21, color: MUTED })
    line(g, 60, 170, 840, 170)
    text(g, `${patient.name}, ${patient.age} y`, 60, 220, { size: 24, weight: 600 }); text(g, fmt(date), 840, 220, { size: 22, color: MUTED, align: 'right' })
    text(g, 'BP 148/92. Pulse 80.', 60, 265, { size: 22, color: MUTED })
    text(g, 'Rx', 60, 360, { size: 64, weight: 800, color: '#0f8a5f' })
    g.save(); g.rotate(-0.02)
    ;['Tab. Amlodipine 5 mg  OD  (morning)', 'Continue Metformin 1 g  BD', 'Low salt diet', 'Home BP twice a week', 'Review after 4 weeks'].forEach((s, i) =>
      text(g, s, 90, 450 + i * 70, { size: 34, color: '#1f3a8a', weight: 500 }))
    g.restore()
    g.strokeStyle = '#1f3a8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 1000); g.bezierCurveTo(600, 940, 640, 1040, 690, 980); g.bezierCurveTo(720, 950, 760, 1010, 820, 990); g.stroke()
    text(g, 'Signature', 690, 1040, { size: 20, color: MUTED, align: 'center' })
    stamp(g, 900, 1200); return blob(c)
  },
  async discharge(date) {
    const [c, g] = sheet()
    let y = letterhead(g, 900, { org: 'Bidar General Hospital', sub: 'Sample hospital, for demo only', band: '#0f1b3d', title: 'Discharge summary', date, extra: [['Admitted', fmt(day(-213))], ['Ward', 'Medicine, bed 14']] })
    ;[['Diagnosis', 'High blood sugar (uncontrolled type 2 diabetes) with dehydration.'],
      ['Treatment', 'IV fluids, insulin for 2 days, then tablets restarted.'],
      ['On discharge', 'Metformin 1 g twice daily. Atorvastatin 10 mg at night.'],
      ['Advice', 'Check sugar daily for 2 weeks. Review with diabetes doctor in 10 days.']]
      .forEach(([k, v], i) => { text(g, k, 60, y + i * 120, { size: 22, weight: 700, color: MUTED }); text(g, v, 60, y + 40 + i * 120, { size: 24 }) })
    stamp(g, 900, 1200); return blob(c)
  },
  async bill(date) {
    const [c, g] = sheet(900, 1100)
    let y = letterhead(g, 900, { org: 'Jan Care Pharmacy', sub: 'Sample bill, for demo only', band: '#e08a00', title: 'Tax invoice', date, extra: [['Bill no.', 'JCP 2417']] })
    const rows = [['Metformin 1000 mg x 60', '₹ 186'], ['Amlodipine 5 mg x 30', '₹ 72'], ['Atorvastatin 10 mg x 30', '₹ 118'], ['Methylcobalamin 1500 x 30', '₹ 210']]
    rows.forEach(([a, b], i) => { text(g, a, 60, y + i * 56, { size: 24 }); text(g, b, 840, y + i * 56, { size: 24, align: 'right' }) })
    const t = y + rows.length * 56 + 10; line(g, 60, t, 840, t, INK)
    text(g, 'Total', 60, t + 50, { size: 28, weight: 700 }); text(g, '₹ 586', 840, t + 50, { size: 28, weight: 700, align: 'right' })
    stamp(g, 900, 1100); return blob(c)
  },
  async vaccine(date) {
    const [c, g] = sheet(1100, 700)
    g.fillStyle = '#0f8a5f'; g.fillRect(0, 0, 1100, 110)
    text(g, 'Vaccination record', 50, 70, { size: 38, weight: 700, color: '#fff' })
    text(g, `${patient.name}, ${patient.age} y. Blood group ${patient.blood}`, 50, 170, { size: 24, weight: 600 })
    ;[['Influenza (yearly)', fmt(date), 'Next due in 12 months'], ['Pneumococcal (PCV13)', fmt(day(-400)), 'Done'], ['Tetanus booster', fmt(day(-900)), 'Next due in 2032']]
      .forEach((r, i) => { const yy = 250 + i * 100; text(g, r[0], 50, yy, { size: 26, weight: 700 }); text(g, `${r[1]}. ${r[2]}`, 50, yy + 38, { size: 22, color: MUTED }); line(g, 50, yy + 62, 1050, yy + 62) })
    stamp(g, 1100, 700); return blob(c)
  },
}

// One small, valid, single-page PDF, built by hand so the viewer has a PDF to show.
function pdf(lines) {
  const esc = s => s.replace(/[\\()]/g, m => '\\' + m)
  const body = ['BT /F1 20 Tf 60 780 Td (' + esc(lines[0]) + ') Tj ET', ...lines.slice(1).map((s, i) => `BT /F1 13 Tf 60 ${740 - i * 24} Td (${esc(s)}) Tj ET`), '1 0 0 RG 3 w 430 60 120 40 re S BT /F1 20 Tf 445 72 Td (SAMPLE) Tj ET'].join('\n')
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  let out = '%PDF-1.4\n'; const off = []
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const x = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
  return new Blob([out], { type: 'application/pdf' })
}

const SAMPLES = [
  { key: 'labSugar', title: 'Diabetes and kidney panel', category: 'Lab report', at: -6, place: 'Bidar City Diagnostics' },
  { key: 'ecg', title: 'ECG at BP check', category: 'Scan or X-ray', at: -24, place: 'MediMitra partner clinic' },
  { key: 'rx', title: 'Prescription, Dr. Vikram Shetty', category: 'Prescription', at: -24, place: 'MediMitra partner clinic' },
  { key: 'bill', title: 'Pharmacy bill, monthly medicines', category: 'Bill or insurance', at: -10, place: 'Jan Care Pharmacy' },
  { key: 'vaccine', title: 'Flu vaccine card', category: 'Vaccination', at: -58, place: 'Primary Health Centre' },
  { key: 'labCbc', title: 'Complete blood count', category: 'Lab report', at: -92, place: 'Bidar City Diagnostics' },
  { key: 'thyroid', title: 'Thyroid profile', category: 'Lab report', at: -92, place: 'Bidar City Diagnostics' },
  { key: 'xray', title: 'Chest X-ray', category: 'Scan or X-ray', at: -150, place: 'Bidar General Hospital' },
  { key: 'discharge', title: 'Discharge summary, high sugar', category: 'Discharge summary', at: -210, place: 'Bidar General Hospital' },
  { key: 'pdf', title: 'Eye check for diabetes', category: 'Scan or X-ray', at: -120, place: 'Bidar Eye Care', pdf: true },
]

let seeding = null
export function seedSamples(force = false) {
  if (!force && localStorage.getItem(FLAG)) return Promise.resolve(false)
  localStorage.setItem(FLAG, '1')
  seeding ??= (async () => {
    await document.fonts?.ready
    for (const s of SAMPLES) {
      const date = day(s.at)
      const b = s.pdf
        ? pdf([s.title, `Patient: ${patient.name}, ${patient.age} y`, `Date: ${fmt(date)}`, `Place: ${s.place} (sample)`, '', 'Right eye: early diabetic changes, no swelling.', 'Left eye: normal.', 'Vision with glasses: 6/9 both eyes.', 'Advice: keep sugar under control, eye check every year.'])
        : await DRAW[s.key](date)
      const ext = s.pdf ? 'pdf' : 'jpg'
      const name = `${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.${ext}`
      await saveFile({ id: `sample-${s.key}`, name, title: s.title, type: b.type, size: b.size, blob: b, category: s.category, date: date.toISOString(), added: new Date().toISOString(), place: s.place, sample: true })
    }
    return true
  })().finally(() => { seeding = null })
  return seeding
}

export async function removeSamples() {
  for (const f of await listFiles()) if (f.sample) await deleteFile(f.id)
}
