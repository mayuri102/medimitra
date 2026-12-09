import { getGatewayUrl } from './ai'

const memo = new Map()

/** Real doctors & hospitals near the patient. Google Places when the gateway has a key, else OpenStreetMap. */
export async function findPlaces({ q = '', city = 'Bidar', lat, lng } = {}) {
  const params = new URLSearchParams({ q, city })
  if (lat && lng) { params.set('lat', lat); params.set('lng', lng) }
  const key = params.toString()
  if (memo.has(key)) return memo.get(key)
  const r = await fetch(`${getGatewayUrl()}/api/places?${key}`, { signal: AbortSignal.timeout(30000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Search failed')
  memo.set(key, j)
  return j
}

export async function whereAmI() {
  const pos = await new Promise((res, rej) => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(res, rej, { timeout: 15000, maximumAge: 6e5 })
    : rej(new Error('Location not available on this device')))
  const { latitude: lat, longitude: lng } = pos.coords
  try {
    const r = await fetch(`${getGatewayUrl()}/api/whereami?lat=${lat}&lng=${lng}`)
    const j = await r.json()
    return { city: j.city || 'Near you', lat, lng }
  } catch { return { city: 'Near you', lat, lng } }
}

/** wa.me needs the number with country code and no symbols */
export const waLink = (phone, text) => {
  let d = String(phone).replace(/\D/g, '')
  if (d.length === 10) d = '91' + d
  if (d.length === 11 && d.startsWith('0')) d = '91' + d.slice(1)
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}
export const telLink = phone => `tel:${String(phone).replace(/[^\d+]/g, '')}`
