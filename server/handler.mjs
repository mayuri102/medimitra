// MediMitra AI gateway — zero dependencies, Node 18+.
// Keeps API keys on the server and falls back across free providers:
//   Groq (fastest) -> Mistral (biggest free quota) -> NVIDIA NIM -> local Ollama.
// Shared request handler, used by server/gateway.mjs (local) and api/*.mjs (Vercel).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { searchPlaces, reverseGeocode } from './places.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = path.join(root, '.env')
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
const env = process.env
const PORT = Number(env.PORT || 8787)

const providers = [
  env.GROQ_API_KEY && { name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', key: env.GROQ_API_KEY, model: env.GROQ_MODEL || 'qwen/qwen3.8-27b' },
  env.GROQ_API_KEY && env.GROQ_MODEL_2 && { name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', key: env.GROQ_API_KEY, model: env.GROQ_MODEL_2, reasoning: true },
  env.MISTRAL_API_KEY && { name: 'mistral', url: 'https://api.mistral.ai/v1/chat/completions', key: env.MISTRAL_API_KEY, model: env.MISTRAL_MODEL || 'mistral-small-latest' },
  env.NVIDIA_API_KEY && { name: 'nvidia', url: 'https://integrate.api.nvidia.com/v1/chat/completions', key: env.NVIDIA_API_KEY, model: env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct', noJsonMode: true },
  env.OLLAMA_MODEL && { name: 'ollama', url: (env.OLLAMA_URL || 'http://127.0.0.1:11434') + '/api/chat', model: env.OLLAMA_MODEL, ollama: true },
].filter(Boolean)

const CARD_TYPES = ['lab_report', 'lab_overview', 'prescription', 'medications', 'appointment', 'appointments', 'doctor', 'doctors', 'emergency', 'queue', 'none']

function systemPrompt(ctx, lang) {
  return `You are "Mitra", a warm, patient voice health companion inside the MediMitra app.
The user is often elderly and not comfortable with technology. Speak simply, kindly and briefly (1-3 short sentences, max ~45 words), like a caring grandchild who is a nurse.
Reply in the same language the user spoke (app language hint: ${lang}). Use plain words, no medical jargon, no markdown, no lists.
You can ONLY use the patient's records below. Never invent values, doctors, dates or medicines. If something is not in the records, say so and offer to help book or ask the doctor.
The "doctors" in the records are only the patient's own past doctors in this demo. When the patient wants to FIND or BOOK a doctor, never name a doctor; say you are showing hospitals and clinics near them in their city, and that they can tap Book appointment to call or WhatsApp.
Never diagnose or change doses. For chest pain, breathing trouble, fainting, stroke signs or very high/low sugar, tell them to call 108 or press the red Emergency button now.

Choose ONE visual card to show on screen alongside your answer:
- lab_report (id = lab report id) — one specific test and its trend
- lab_overview — all latest lab results
- prescription (id = prescription id)
- medications — today's medicine schedule / refills
- appointment (id = appointment id) — one past or upcoming visit
- appointments — list of upcoming and past visits
- queue — live waiting status for today's appointment
- doctors (q = what to search on the map, e.g. "heart", "eye", a hospital or doctor name) for finding or booking a real doctor or hospital near the patient's city. The card shows real places with WhatsApp and Call buttons.
- emergency — emergency medical card
- none — small talk

Return ONLY JSON: {"speech": string, "card": {"type": one of ${JSON.stringify(CARD_TYPES)}, "id"?: string, "q"?: string}, "suggestions": [up to 3 very short follow-up questions (max 6 words) the patient could ask YOU about their own records, medicines, visits or booking]}

Today is ${new Date().toDateString()}.
PATIENT RECORDS (JSON):
${JSON.stringify(ctx)}`
}

async function callProvider(p, messages) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), Number(env.TIMEOUT_MS || 20000))
  try {
    if (p.ollama) {
      const r = await fetch(p.url, {
        method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: p.model, messages, stream: false, format: 'json', think: false, options: { temperature: 0.3 } }),
      })
      if (!r.ok) throw new Error(`ollama ${r.status}`)
      return (await r.json()).message?.content
    }
    const body = { model: p.model, messages, temperature: 0.3, max_tokens: p.reasoning ? 1500 : 500 }
    if (p.reasoning) body.reasoning_effort = 'low'
    if (!p.noJsonMode) body.response_format = { type: 'json_object' }
    const r = await fetch(p.url, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
      body: JSON.stringify(body),
    })
    if (!r.ok) throw new Error(`${p.name} ${r.status}: ${(await r.text()).slice(0, 200)}`)
    return (await r.json()).choices?.[0]?.message?.content
  } finally { clearTimeout(t) }
}

function parse(text) {
  if (!text) throw new Error('empty')
  const m = text.match(/\{[\s\S]*\}/)
  const j = JSON.parse(m ? m[0] : text)
  if (typeof j.speech !== 'string') throw new Error('no speech')
  if (!j.card || !CARD_TYPES.includes(j.card.type)) j.card = { type: 'none' }
  j.suggestions = Array.isArray(j.suggestions) ? j.suggestions.slice(0, 3).map(String) : []
  return j
}

async function chat({ history = [], message, context, lang = 'en-IN' }) {
  const messages = [
    { role: 'system', content: systemPrompt(context, lang) },
    ...history.slice(-8).map(h => ({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.content).slice(0, 800) })),
    { role: 'user', content: String(message).slice(0, 1000) },
  ]
  const errors = []
  for (const p of providers) {
    try {
      const out = parse(await callProvider(p, messages))
      return { ...out, provider: p.name, model: p.model }
    } catch (e) { errors.push(`${p.name}: ${e.message}`); console.warn('[gateway]', p.name, 'failed:', e.message) }
  }
  const err = new Error(providers.length ? 'All providers failed' : 'No AI provider configured')
  err.details = errors
  throw err
}

// Simple per-IP limiter so a public demo link can't burn the free quota
const hits = new Map()
function limited(ip) {
  const now = Date.now(), w = hits.get(ip)?.filter(t => now - t < 60000) || []
  w.push(now); hits.set(ip, w)
  return w.length > Number(env.RATE_PER_MIN || 40)
}

const dist = path.join(root, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' }

export async function handle(req, res, forcedPath) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.end()
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)) }

  const url = new URL(req.url, 'http://x')
  if (forcedPath) url.pathname = forcedPath
  if (url.pathname === '/api/health') return send(200, { ok: true, providers: providers.map(p => `${p.name}:${p.model}`), places: env.GOOGLE_MAPS_API_KEY ? 'google' : 'osm', stt: !!env.GROQ_API_KEY })
  if (url.pathname === '/api/places') {
    if (limited(req.socket.remoteAddress)) return send(429, { error: 'Too many requests, slow down' })
    try { return send(200, await searchPlaces(Object.fromEntries(url.searchParams), env)) }
    catch (e) { return send(502, { error: e.message }) }
  }
  if (url.pathname === '/api/whereami') {
    try { return send(200, await reverseGeocode(+url.searchParams.get('lat'), +url.searchParams.get('lng'))) }
    catch (e) { return send(502, { error: e.message }) }
  }
  // Speech to text: the app posts recorded audio (webm/ogg/mp4/wav), we transcribe with Groq Whisper.
  if (url.pathname === '/api/stt' && req.method === 'POST') {
    if (limited(req.socket.remoteAddress)) return send(429, { error: 'Too many requests, slow down' })
    if (!env.GROQ_API_KEY) return send(503, { error: 'Speech service needs GROQ_API_KEY' })
    const chunks = []; let size = 0
    for await (const c of req) { chunks.push(c); size += c.length; if (size > 15e6) return send(413, { error: 'too large' }) }
    const type = (req.headers['content-type'] || 'audio/webm').split(';')[0]
    const ext = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav' }[type] || 'webm'
    const form = new FormData()
    form.append('file', new Blob([Buffer.concat(chunks)], { type }), `speech.${ext}`)
    form.append('model', env.STT_MODEL || 'whisper-large-v3-turbo')
    form.append('response_format', 'json')
    const lang = (url.searchParams.get('lang') || '').slice(0, 2)
    if (/^(en|hi|kn|ta|te|mr|ml|bn|gu)$/.test(lang)) form.append('language', lang)
    try {
      const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` }, body: form, signal: AbortSignal.timeout(20000) })
      const j = await r.json()
      if (!r.ok) return send(502, { error: j.error?.message || `stt ${r.status}` })
      return send(200, { text: (j.text || '').trim() })
    } catch (e) { return send(502, { error: e.message }) }
  }
  if (url.pathname === '/api/chat' && req.method === 'POST') {
    if (limited(req.socket.remoteAddress)) return send(429, { error: 'Too many requests, slow down' })
    let raw = ''
    for await (const c of req) { raw += c; if (raw.length > 200000) return send(413, { error: 'too large' }) }
    try { return send(200, await chat(JSON.parse(raw))) }
    catch (e) { return send(502, { error: e.message, details: e.details }) }
  }
  // Serve the built web app too, so one process = whole product
  if (req.method === 'GET' && fs.existsSync(dist)) {
    let f = path.join(dist, decodeURIComponent(req.url.split('?')[0]))
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html')
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' })
    return fs.createReadStream(f).pipe(res)
  }
  send(404, { error: 'not found' })
}

export const banner = () => `MediMitra gateway on :${PORT} → ${providers.map(p => p.name).join(' → ') || 'NO PROVIDERS (set keys in .env)'}`
export { PORT }
