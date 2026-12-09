import { useEffect, useState } from 'react'
import { Building2, Stethoscope, MapPin, Star, Phone, MessageCircle, Map, CalendarPlus, SearchX, WifiOff, Navigation, Check, LocateFixed } from 'lucide-react'
import { useApp } from '../store'
import { findPlaces, waLink, telLink, whereAmI } from '../places'
import { patient } from '../data'
import { Sheet } from './ui'

export function useNearby(q) {
  const { settings } = useApp()
  const loc = settings.location
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    setState(s => ({ ...s, status: 'loading' }))
    const t = setTimeout(() => {
      findPlaces({ q, city: loc.city, lat: loc.lat, lng: loc.lng })
        .then(data => live && setState({ status: data.places.length ? 'full' : 'empty', data, error: null }))
        .catch(e => live && setState({ status: 'error', data: null, error: e.message }))
    }, 250)
    return () => { live = false; clearTimeout(t) }
  }, [q, loc.city, loc.lat, loc.lng, tick])
  return { ...state, retry: () => setTick(x => x + 1) }
}

export function BookSheet({ place, onClose }) {
  const { notify } = useApp()
  const msg = `Namaste, I would like to book an appointment at ${place.name}. Name: ${patient.name}, age ${patient.age}. Please share the available time. (Sent from MediMitra)`
  const has = !!place.phone
  return (
    <Sheet onClose={onClose} title="Book appointment">
      <div className="col" style={{ gap: 'var(--space-md)' }}>
        <div>
          <div className="bold">{place.name}</div>
          <div className="faint">{place.address}</div>
          {has && <div className="small num" style={{ marginTop: 'var(--space-2xs)' }}>{place.phone}</div>}
        </div>
        <a className="contact-opt" href={has ? waLink(place.phone, msg) : undefined} target="_blank" rel="noreferrer" aria-disabled={!has} onClick={() => has && notify('Opening WhatsApp')}>
          <span className="icon-btn whatsapp"><MessageCircle size={24} /></span>
          <span className="grow"><b>WhatsApp</b><span className="faint" style={{ display: 'block' }}>Opens a chat with your booking message ready</span></span>
        </a>
        <a className="contact-opt" href={has ? telLink(place.phone) : undefined} aria-disabled={!has}>
          <span className="icon-btn blue"><Phone size={24} /></span>
          <span className="grow"><b>Call</b><span className="faint" style={{ display: 'block' }}>Talk to the reception directly</span></span>
        </a>
        {!has && <div className="tint amber small">This place has no phone number on the map yet. Open it in Google Maps to find one.</div>}
        <a className="btn ghost block" href={place.mapsUri} target="_blank" rel="noreferrer"><Map size={18} /> Open in Google Maps</a>
      </div>
    </Sheet>
  )
}

export function PlaceCard({ place, onBook }) {
  const isClinic = /clinic|doctor|dentist/i.test(place.kind)
  return (
    <article className="panel place">
      <div className="place-head">
        <span className="place-icon">{isClinic ? <Stethoscope size={22} /> : <Building2 size={22} />}</span>
        <div className="grow">
          <h3>{place.name}</h3>
          <div className="meta">
            <span>{place.kind}</span>
            {place.distanceKm != null && <span><Navigation size={13} /> {place.distanceKm} km</span>}
            {place.rating && <span><Star size={13} /> {place.rating} ({place.reviews})</span>}
            {place.openNow != null && <span className={place.openNow ? 'pill good' : 'pill bad'}>{place.openNow ? 'Open now' : 'Closed now'}</span>}
          </div>
        </div>
      </div>
      <div className="row align-top small muted"><MapPin size={16} style={{ flexShrink: 0, marginTop: 2 }} /> <span>{place.address}</span></div>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => onBook(place)}><CalendarPlus size={18} /> Book appointment</button>
        <a className="btn ghost" href={place.mapsUri} target="_blank" rel="noreferrer" aria-label={`Directions to ${place.name}`}><Map size={18} /> Map</a>
      </div>
    </article>
  )
}

export function PlaceSkeletons({ n = 4 }) {
  return Array.from({ length: n }, (_, i) => (
    <div key={i} className="panel place" aria-hidden="true">
      <div className="place-head"><div className="skeleton" style={{ width: 48, height: 48 }} /><div className="grow col"><div className="skeleton" style={{ height: 18, width: '70%' }} /><div className="skeleton" style={{ height: 14, width: '40%' }} /></div></div>
      <div className="skeleton" style={{ height: 44 }} />
    </div>
  ))
}

/** Search results for real places, with all four states */
export function NearbyResults({ q, limit, layout = 'grid two' }) {
  const { settings } = useApp()
  const { status, data, error, retry } = useNearby(q)
  const [booking, setBooking] = useState(null)
  const list = data?.places?.slice(0, limit) || []
  return (
    <div className="col" aria-live="polite" aria-busy={status === 'loading'}>
      {status === 'loading' && <div className={layout}><PlaceSkeletons n={limit ? Math.min(limit, 4) : 4} /></div>}
      {status === 'error' && (
        <div className="panel empty">
          <span className="icon-btn"><WifiOff size={26} /></span>
          <b>Could not search the map</b>
          <p className="faint">{error}. Check the internet connection, then try again.</p>
          <button type="button" className="btn primary" onClick={retry}>Try again</button>
        </div>
      )}
      {status === 'empty' && (
        <div className="panel empty">
          <span className="icon-btn"><SearchX size={26} /></span>
          <b>Nothing found for “{q}” in {settings.location.city}</b>
          <p className="faint">Try a doctor’s name, a hospital, or a word like heart, sugar or eye.</p>
        </div>
      )}
      {status === 'full' && (
        <>
          <div className="source-note faint">
            {data.matched ? <Check size={16} /> : <Building2 size={16} />}
            <span>
              {data.matched ? `${data.places.length} places in ${data.city}` : `No specialist named for “${q}”, showing general hospitals in ${data.city}`}
              {data.source === 'osm' ? ', from OpenStreetMap' : ', from Google Maps'}
            </span>
          </div>
          <div className={layout}>{list.map(p => <PlaceCard key={p.id} place={p} onBook={setBooking} />)}</div>
        </>
      )}
      {booking && <BookSheet place={booking} onClose={() => setBooking(null)} />}
    </div>
  )
}

export const CITIES = ['Bidar', 'Kalaburagi', 'Humnabad', 'Basavakalyan', 'Hyderabad', 'Bengaluru']

export function LocationSheet({ onClose }) {
  const { settings, setSettings, notify } = useApp()
  const [busy, setBusy] = useState(false)
  const [custom, setCustom] = useState('')
  const pick = city => { setSettings({ location: { city } }); notify(`Showing doctors in ${city}`); onClose() }
  async function gps() {
    setBusy(true)
    try { const l = await whereAmI(); setSettings({ location: l }); notify(`Showing doctors near ${l.city}`); onClose() }
    catch { notify('Could not get your location. Pick a city instead.') }
    finally { setBusy(false) }
  }
  return (
    <Sheet onClose={onClose} title="Your location">
      <div className="col" style={{ gap: 'var(--space-md)' }}>
        <button type="button" className="btn primary block lg" onClick={gps} disabled={busy}><LocateFixed size={20} /> {busy ? 'Finding you…' : 'Use my current location'}</button>
        <div className="chips" style={{ flexWrap: 'wrap' }}>
          {CITIES.map(c => <button type="button" key={c} className={`chip ${settings.location.city === c ? 'on' : ''}`} onClick={() => pick(c)}>{c}</button>)}
        </div>
        <form className="row" onSubmit={e => { e.preventDefault(); custom.trim() && pick(custom.trim()) }}>
          <input className="field grow" name="city" autoComplete="address-level2" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Another town or city" aria-label="Town or city" />
          <button type="submit" className="btn night">Set</button>
        </form>
      </div>
    </Sheet>
  )
}
