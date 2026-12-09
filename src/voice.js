// Speech in/out for browsers and the Android app.
// Listening tries the built-in recogniser first (Chrome/Edge/Safari: Web Speech API,
// Android: native plugin). Where that is missing or blocked (Brave, Firefox, phones
// without Google speech), we record the audio and the gateway transcribes it with
// Groq Whisper.
import { SpeechRecognition as NativeSR } from '@capacitor-community/speech-recognition'
import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { getGatewayUrl } from './ai'

const isNative = () => !!window.Capacitor?.isNativePlatform?.()
const WebSR = window.SpeechRecognition || window.webkitSpeechRecognition
const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
const isBrave = () => !!navigator.brave
// Errors that mean "the recogniser itself cannot work here", so recording is worth a try
const FALLBACK_ERRORS = /network|service-not-allowed|language-not-supported|not available|not supported|unavailable/i

export const voiceSupported = () => isNative() || !!WebSR || canRecord()

let webRec = null
let recorder = null
let nativeActive = false

/** Listen once. onPartial(text) streams words; resolves with the final text. */
export async function listen(lang, onPartial) {
  if (isNative()) {
    try {
      const text = await listenNative(lang, onPartial)
      if (text !== null) return text
    } catch (e) {
      if (/denied|permission/i.test(e.message)) throw e
    }
    return listenRecorded(lang, onPartial)
  }
  if (WebSR && !isBrave()) {
    try { return await listenWeb(lang, onPartial) }
    catch (e) { if (!FALLBACK_ERRORS.test(e.message) || !canRecord()) throw friendly(e) }
  }
  if (!canRecord()) throw new Error('Voice is not supported in this browser. Please type instead.')
  return listenRecorded(lang, onPartial)
}

function friendly(e) {
  if (/not-allowed|denied|permission/i.test(e.message)) return new Error('not-allowed')
  if (/audio-capture/.test(e.message)) return new Error('No microphone was found. Please type instead.')
  return e
}

// Android native recogniser. Resolves null when the phone has no usable recogniser.
async function listenNative(lang, onPartial) {
  const { available } = await NativeSR.available().catch(() => ({ available: false }))
  if (!available) return null
  const perm = await NativeSR.requestPermissions()
  if (perm.speechRecognition !== 'granted') throw new Error('Microphone permission denied')
  let last = ''
  nativeActive = true
  const partial = await NativeSR.addListener('partialResults', r => { last = r.matches?.[0] || last; onPartial?.(last) })
  return new Promise(resolve => {
    let state, settled = false
    const done = value => {
      if (settled) return; settled = true; nativeActive = false
      partial.remove(); state?.remove(); clearTimeout(timer); resolve(value)
    }
    const timer = setTimeout(() => { NativeSR.stop().catch(() => {}); done(last) }, 15000)
    NativeSR.addListener('listeningState', s => { if (s.status === 'stopped') setTimeout(() => done(last), 250) }).then(h => { state = h })
    NativeSR.start({ language: lang, maxResults: 1, partialResults: true, popup: false })
      .then(r => { if (r?.matches?.[0]) { last = r.matches[0]; onPartial?.(last) } })
      // "No match" just means silence; anything else means the recogniser is broken here
      .catch(e => done(/no match|didn't understand|7/i.test(String(e?.message)) ? last : (last || null)))
  })
}

function listenWeb(lang, onPartial) {
  return new Promise((resolve, reject) => {
    webRec = new WebSR()
    webRec.lang = lang
    webRec.interimResults = true
    webRec.continuous = false
    let finalText = '', failed = false
    webRec.onresult = e => {
      finalText = Array.from(e.results).map(r => r[0].transcript).join('')
      onPartial?.(finalText)
    }
    webRec.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      failed = true; reject(new Error(e.error))
    }
    webRec.onend = () => { if (!failed) resolve(finalText) }
    try { webRec.start() } catch (e) { reject(e) }
  })
}

// Record until the person stops talking, then send to the gateway for transcription.
async function listenRecorded(lang, onPartial) {
  const base = getGatewayUrl()
  if (isNative() && !base) throw new Error('Voice needs the AI gateway. Add its address in Settings, or type instead.')
  let stream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) }
  catch (e) { throw friendly(new Error(e.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed')) }

  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported?.(t)) || ''
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
  recorder = rec
  const chunks = []
  rec.ondataavailable = e => e.data.size && chunks.push(e.data)

  // Simple voice activity detection: stop 1.4 s after speech ends, or after 7 s of silence.
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const analyser = ctx.createAnalyser(); analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const buf = new Float32Array(analyser.fftSize)
  let spoke = false, lastLoud = performance.now()
  const started = performance.now()
  const tick = setInterval(() => {
    analyser.getFloatTimeDomainData(buf)
    const rms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length)
    const now = performance.now()
    if (rms > 0.02) { spoke = true; lastLoud = now }
    if ((spoke && now - lastLoud > 1400) || (!spoke && now - started > 7000) || now - started > 15000) stop()
  }, 100)
  const stop = () => { if (rec.state === 'recording') rec.stop() }

  const blob = await new Promise(resolve => {
    rec.onstop = () => resolve(new Blob(chunks, { type: (rec.mimeType || mime || 'audio/webm').split(';')[0] }))
    rec.start(250)
  })
  clearInterval(tick); stream.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); recorder = null
  if (!spoke || blob.size < 2000) return ''

  onPartial?.('…')
  const r = await fetch(`${base}/api/stt?lang=${encodeURIComponent(lang)}`, { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob })
    .catch(() => { throw new Error('Could not reach the voice service. Please type instead.') })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ? `Voice service: ${j.error}` : 'Voice service is unavailable. Please type instead.')
  onPartial?.(j.text || '')
  return j.text || ''
}

export function stopListening() {
  if (recorder?.state === 'recording') { recorder.stop(); return }
  if (isNative() && nativeActive) NativeSR.stop().catch(() => {})
  else webRec?.stop()
}

export async function speak(text, lang, rate = 0.95) {
  stopSpeaking()
  if (isNative()) return TextToSpeech.speak({ text, lang, rate, pitch: 1.0, category: 'playback' }).catch(() => {})
  if (!window.speechSynthesis) return
  const voices = await loadVoices()
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang; u.rate = rate
    const v = voices.find(v => v.lang === lang) || voices.find(v => v.lang.startsWith(lang.slice(0, 2)))
    if (v) u.voice = v
    u.onend = res; u.onerror = res
    speechSynthesis.speak(u)
    // Chrome sometimes never fires onend for long text
    setTimeout(res, Math.max(4000, text.length * 120))
  })
}

// Voices load asynchronously in Chrome/Brave; the first call often sees an empty list.
function loadVoices() {
  const now = speechSynthesis.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise(res => {
    const t = setTimeout(() => res(speechSynthesis.getVoices()), 800)
    speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); res(speechSynthesis.getVoices()) }, { once: true })
  })
}

export function stopSpeaking() {
  if (isNative()) TextToSpeech.stop().catch(() => {})
  else window.speechSynthesis?.cancel()
}
