import { patient, doctors, appointments, medications, prescriptions, labReports, vitals, careCircle } from './data'

const docName = id => doctors.find(d => d.id === id)?.name

// Compact, model-friendly view of the records (keeps prompts small & fast)
export function buildContext() {
  return {
    patient: { name: patient.name, age: patient.age, blood: patient.blood, allergies: patient.allergies, conditions: patient.conditions },
    appointments: appointments.map(a => ({ id: a.id, doctor: docName(a.doctorId), when: a.when, status: a.status, reason: a.reason, summary: a.summary, queue: a.queue && { token: a.queue.token, nowServing: a.queue.current, delayMins: a.queue.delayMins, room: a.queue.room }, prep: a.prep })),
    medications: medications.map(m => ({ name: m.name, strength: m.strength, purpose: m.purpose, how: m.plain, food: m.food, tabletsLeft: m.left, daysLeft: Math.floor(m.left / m.perDay) })),
    prescriptions: prescriptions.map(r => ({ id: r.id, doctor: docName(r.doctorId), date: r.date, title: r.title, items: r.items, advice: r.advice })),
    labReports: labReports.map(l => ({ id: l.id, name: l.name, unit: l.unit, latest: l.history.at(-1)[1], previous: l.history.at(-2)?.[1], normal: l.range, status: l.status, date: l.date })),
    vitals: { bp: vitals.bp.value, sugarToday: vitals.sugar.value },
    doctors: doctors.map(d => ({ id: d.id, name: d.name, spec: d.spec, specId: d.specId, fee: d.fee, next: d.next, langs: d.langs })),
    family: careCircle.map(c => ({ name: c.name, relation: c.relation })),
    city: JSON.parse(localStorage.getItem('mm_settings') || '{}').location?.city || 'Bidar',
  }
}

export function getGatewayUrl() {
  const saved = localStorage.getItem('mm_gateway')
  if (saved) return saved.replace(/\/$/, '')
  const isNative = window.Capacitor?.isNativePlatform?.()
  return isNative ? (import.meta.env.VITE_GATEWAY_URL || '') : ''
}

export async function askAI(message, history, lang) {
  const base = getGatewayUrl()
  const isNative = window.Capacitor?.isNativePlatform?.()
  if (isNative && !base) return { ...offlineAnswer(message), provider: 'offline' }
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 25000)
    const r = await fetch(`${base}/api/chat`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history, lang, context: buildContext() }),
    })
    clearTimeout(t)
    if (!r.ok) throw new Error(`gateway ${r.status}`)
    return await r.json()
  } catch (e) {
    console.warn('AI gateway unavailable, using offline answers:', e.message)
    return { ...offlineAnswer(message), provider: 'offline' }
  }
}

// ---------- Offline brain: keyword intents so the app always answers ----------
const has = (t, ...words) => words.some(w => t.includes(w))
const fmtDay = iso => new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export function offlineAnswer(raw) {
  const t = raw.toLowerCase()
  const upcoming = appointments.filter(a => a.status === 'upcoming').sort((a, b) => a.when.localeCompare(b.when))
  const past = appointments.filter(a => a.status === 'done').sort((a, b) => b.when.localeCompare(a.when))

  if (has(t, 'chest pain', 'breath', 'faint', 'stroke', 'emergency', 'ambulance', 'help me', 'bachao')) {
    return { speech: 'This could be serious. Please call 108 now, or press the red Emergency button. I am showing your emergency card for the doctors.', card: { type: 'emergency' }, suggestions: ['Call my daughter', 'Show my medicines'] }
  }
  const lab = labReports.find(l => has(t, l.short.toLowerCase(), ...l.name.toLowerCase().split(/[ ()]+/).filter(w => w.length > 3 && !['blood', 'month'].includes(w))))
  if (lab) return { speech: lab.plain, card: { type: 'lab_report', id: lab.id }, suggestions: ['Show all my reports', 'What should I eat?', 'Book my diabetes doctor'] }
  if (has(t, 'sugar', 'diabet')) {
    const l = labReports[0]
    return { speech: `Your sugar this morning was ${vitals.sugar.value}. ${l.plain}`, card: { type: 'lab_report', id: l.id }, suggestions: ['Show all my reports', 'My medicines today'] }
  }
  if (has(t, 'report', 'test', 'lab', 'result')) {
    return { speech: 'Here are your latest test results. Cholesterol is now normal, sugar is improving, and the kidney value is something to watch.', card: { type: 'lab_overview' }, suggestions: ['Explain my HbA1c', 'Kidney report'] }
  }
  if (has(t, 'wait', 'queue', 'token', 'late', 'turn', 'when should i leave')) {
    const a = upcoming[0], q = a.queue
    return { speech: `You are token ${q.token}. The doctor is now seeing token ${q.current} and running about ${q.delayMins} minutes late. Leaving home 30 minutes before is enough.`, card: { type: 'queue', id: a.id }, suggestions: ['Where is the room?', 'Call the clinic'] }
  }
  if (has(t, 'prescription', 'parchi', 'doctor wrote', 'what did the doctor')) {
    const rx = has(t, 'bp', 'pressure', 'heart') ? prescriptions[1] : prescriptions[0]
    return { speech: `This is your ${rx.title} prescription from ${docName(rx.doctorId)}. ${rx.advice}`, card: { type: 'prescription', id: rx.id }, suggestions: ['When do I take them?', 'Order refills'] }
  }
  if (has(t, 'medicine', 'tablet', 'pill', 'dose', 'dawai', 'refill', 'take')) {
    const low = medications.filter(m => m.left / m.perDay <= 5)
    return { speech: `You have ${medications.length} medicines today. ${low.length ? `${low.map(m => m.name).join(' and ')} will finish in a few days — shall I remind Neha to order it?` : ''}`, card: { type: 'medications' }, suggestions: ['Order refills', 'Why do I take Metformin?'] }
  }
  if (has(t, 'last', 'previous', 'past', 'earlier', 'pichli')) {
    const a = past[0]
    return { speech: `Your last visit was with ${docName(a.doctorId)} on ${fmtDay(a.when)}. ${a.summary}`, card: { type: 'appointment', id: a.id }, suggestions: ['All my visits', 'Show that prescription'] }
  }
  if (has(t, 'book', 'find', 'need a doctor', 'specialist', 'heart', 'knee', 'eye', 'dentist', 'teeth', 'joint')) {
    const map = [['heart', 'cardio'], ['knee', 'ortho'], ['joint', 'ortho'], ['bone', 'ortho'], ['eye', 'eye'], ['teeth', 'dental'], ['dentist', 'dental'], ['tooth', 'dental'], ['sad', 'mind'], ['sleep', 'mind'], ['sugar', 'diabetes']]
    const specId = map.find(([k]) => t.includes(k))?.[1] || 'general'
    return { speech: 'Here are hospitals and clinics near you. Tap Book appointment to call them or message them on WhatsApp.', card: { type: 'doctors', specId }, suggestions: ['Find an eye hospital', 'My next appointment'] }
  }
  if (has(t, 'appointment', 'visit', 'next', 'upcoming', 'today', 'tomorrow', 'schedule')) {
    const a = upcoming[0]
    return { speech: `Your next visit is ${fmtDay(a.when)} at ${fmtTime(a.when)} with ${docName(a.doctorId)}, for ${a.reason.toLowerCase()}.`, card: { type: 'appointment', id: a.id }, suggestions: ['How long is the wait?', 'What should I bring?', 'All my visits'] }
  }
  if (has(t, 'allerg', 'blood group')) return { speech: `Your blood group is ${patient.blood}. You are allergic to ${patient.allergies.join(' and ')}.`, card: { type: 'emergency' }, suggestions: [] }
  if (has(t, 'hello', 'hi', 'namaste', 'namaskara', 'how are you')) return { speech: `Namaste ${patient.first}! I can tell you about your medicines, visits and reports. What would you like to know?`, card: { type: 'none' }, suggestions: ['My medicines today', 'My next appointment', 'My latest reports'] }
  return { speech: 'I can help with your medicines, appointments, prescriptions and test reports. Try asking: "When is my next appointment?"', card: { type: 'none' }, suggestions: ['My next appointment', 'Explain my sugar report', 'Medicines today'] }
}
