// Doctor & hospital search. Google Places (New) when GOOGLE_MAPS_API_KEY is set (has phone numbers),
// otherwise OpenStreetMap (free, real places, usually no phone numbers).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const UA = 'MediMitra-hackathon/0.1'
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://z.overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
const SNAP = path.join(path.dirname(fileURLToPath(import.meta.url)), 'bidar-osm.json')
const BIDAR = { lat: 17.9133, lng: 77.5301, name: 'Bidar' }
const cache = new Map()
const cached = async (key, ttl, fn) => {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.t < ttl) return hit.v
  const v = await fn(); cache.set(key, { t: Date.now(), v }); return v
}

// what people type -> words that appear in place names / specialities
const TOPICS = [
  [/heart|cardi|bp|blood pressure|chest/, ['heart', 'cardi'], 'cardiologist'],
  [/sugar|diabet|thyroid|endocrin/, ['diabet', 'endocrin', 'sugar'], 'diabetologist'],
  [/eye|vision|cataract|nethra|ophthal/, ['eye', 'nethra', 'netra', 'ophthal', 'vision'], 'eye hospital'],
  [/bone|joint|knee|ortho|back pain|fracture/, ['ortho', 'bone', 'joint', 'rehab'], 'orthopaedic'],
  [/teeth|tooth|dental|dentist/, ['dental', 'dent', 'tooth'], 'dentist'],
  [/child|baby|kid|paediat|pediat/, ['child', 'paediat', 'pediat', 'baby', 'kid'], 'child specialist'],
  [/mind|mental|depress|anxiety|sleep|psych|neuro|brain/, ['mind', 'neuro', 'psych'], 'psychiatrist neurologist'],
  [/ear|nose|throat|ent\b/, ['ent', 'ear'], 'ENT specialist'],
  [/women|pregnan|gyn|maternity/, ['women', 'maternity', 'gyn', 'mother'], 'gynaecologist'],
  [/skin|derma|hair/, ['skin', 'derma'], 'dermatologist'],
]
const topicOf = q => TOPICS.find(([re]) => re.test(q))

export async function geocode(city) {
  if (/^bidar$/i.test(city.trim())) return BIDAR
  return cached('geo:' + city.toLowerCase(), 864e5, async () => {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(city)}`, { headers: { 'User-Agent': UA } })
    const j = await r.json()
    if (!j[0]) throw new Error('City not found')
    return { lat: +j[0].lat, lng: +j[0].lon, name: j[0].name }
  })
}

export async function reverseGeocode(lat, lng) {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat=${lat}&lon=${lng}`, { headers: { 'User-Agent': UA } })
  const j = await r.json()
  const a = j.address || {}
  return { city: a.city || a.town || a.county || a.state_district || j.name || 'Your area', lat, lng }
}

const km = (a, b) => {
  const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return +(2 * R * Math.asin(Math.sqrt(x))).toFixed(1)
}
const mapsSearch = (name, city) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${city}`)}`

async function google({ q, city, center, key }) {
  const t = topicOf(q.toLowerCase())
  const textQuery = `${q ? (t ? t[2] : q) : 'hospital'} ${t || !q ? '' : 'doctor clinic hospital '}in ${city}`.replace(/\s+/g, ' ')
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', 'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.location,places.rating,places.userRatingCount,places.googleMapsUri,places.primaryTypeDisplayName,places.currentOpeningHours.openNow',
    },
    body: JSON.stringify({ textQuery, languageCode: 'en', regionCode: 'IN', pageSize: 20, locationBias: { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: 20000 } } }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(j.error?.message || `Google Places ${r.status}`)
  return (j.places || []).map(p => ({
    id: p.id, name: p.displayName?.text, kind: p.primaryTypeDisplayName?.text || 'Clinic',
    address: p.shortFormattedAddress || p.formattedAddress, phone: p.internationalPhoneNumber || p.nationalPhoneNumber || null,
    rating: p.rating || null, reviews: p.userRatingCount || 0, openNow: p.currentOpeningHours?.openNow ?? null,
    distanceKm: p.location ? km(center, { lat: p.location.latitude, lng: p.location.longitude }) : null,
    mapsUri: p.googleMapsUri || mapsSearch(p.displayName?.text, city),
  }))
}

function shape(elements, city, center) {
  const seen = new Set()
  return elements.filter(e => e.tags?.name && !seen.has(e.tags.name) && seen.add(e.tags.name)).map(e => {
      const t = e.tags, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon
      const addr = [t['addr:street'] || t['addr:place'], t['addr:suburb'], t['addr:city'] || city].filter(Boolean).join(', ')
      return {
        id: `osm-${e.type}-${e.id}`, name: t.name, kind: (t.amenity || t.healthcare || 'clinic').replace(/^./, c => c.toUpperCase()),
        speciality: t['healthcare:speciality'] || '', address: addr || city,
        phone: t.phone || t['contact:phone'] || t['contact:mobile'] || null, rating: null, reviews: 0, openNow: null,
        distanceKm: lat ? km(center, { lat, lng }) : null, mapsUri: mapsSearch(t.name, city),
      }
    }).sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))

}

let refreshing = false
async function refreshSnapshot(query) {
  if (refreshing) return
  refreshing = true
  try {
    for (const host of OVERPASS) {
      const r = await fetch(host, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query) }).catch(() => null)
      if (r?.ok) { const j = await r.json(); if (j.elements?.length) fs.writeFileSync(SNAP, JSON.stringify(j.elements)); break }
    }
  } finally { refreshing = false }
}

async function osm({ q, city, center }) {
  const all = await cached(`osm:${center.lat.toFixed(2)},${center.lng.toFixed(2)}`, 36e5, async () => {
    const query = `[out:json][timeout:25];(nwr["amenity"~"hospital|clinic|doctors|dentist"](around:12000,${center.lat},${center.lng});nwr["healthcare"~"hospital|clinic|doctor|dentist"](around:12000,${center.lat},${center.lng}););out center tags 200;`
    const nearBidar = Math.abs(center.lat - BIDAR.lat) < 0.2 && Math.abs(center.lng - BIDAR.lng) < 0.2
    // Bidar: answer instantly from the snapshot, refresh it in the background
    if (nearBidar && fs.existsSync(SNAP) && !process.env.SAVE_SNAPSHOT) {
      if (!process.env.VERCEL) setTimeout(() => refreshSnapshot(query).catch(() => {}), 0)
      return shape(JSON.parse(fs.readFileSync(SNAP, 'utf8')), city, center)
    }
    let elements = null
    for (const host of OVERPASS) {
      try {
        const r = await fetch(host, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query) })
        if (r.ok) { elements = (await r.json()).elements; break }
      } catch {}
    }
    // offline snapshot keeps the Bidar demo working without internet
    if (!elements && Math.abs(center.lat - BIDAR.lat) < 0.2 && Math.abs(center.lng - BIDAR.lng) < 0.2 && fs.existsSync(SNAP)) elements = JSON.parse(fs.readFileSync(SNAP, 'utf8'))
    if (!elements) throw new Error('Map search is busy, try again in a minute')
    if (process.env.SAVE_SNAPSHOT) fs.writeFileSync(SNAP, JSON.stringify(elements))
    return shape(elements, city, center)
  })
  const s = q.toLowerCase().trim()
  if (!s) return { places: all, matched: true }
  const t = topicOf(s)
  const words = t ? t[1] : [s]
  const hits = all.filter(p => words.some(w => (p.name + ' ' + p.speciality + ' ' + p.address).toLowerCase().includes(w)))
  // a topic with no named specialist: general & multi-speciality hospitals still treat it
  if (!hits.length && t) {
    // general hospitals only: drop places that are clearly another specialty (eye, dental, child...)
    const other = TOPICS.filter(x => x !== t).flatMap(x => x[1])
    const general = all.filter(p => /hospital|multi|general|care|clinic/i.test(p.name) && !other.some(w => (p.name + ' ' + p.speciality).toLowerCase().includes(w)))
    return { places: general, matched: false }
  }
  return { places: hits, matched: hits.length > 0 }
}

export async function searchPlaces({ q = '', city = 'Bidar', lat, lng }, env) {
  const center = lat && lng ? { lat: +lat, lng: +lng } : await geocode(city)
  if (env.GOOGLE_MAPS_API_KEY) {
    try {
      const places = await cached(`g:${q}:${city}:${center.lat.toFixed(2)}`, 6e5, () => google({ q, city, center, key: env.GOOGLE_MAPS_API_KEY }))
      return { source: 'google', city, matched: true, places }
    } catch (e) { console.warn('[places] google failed, using OpenStreetMap:', e.message) }
  }
  const r = await osm({ q, city, center })
  return { source: 'osm', city, ...r }
}
