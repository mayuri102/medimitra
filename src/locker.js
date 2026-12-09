// MediLocker: files live on the device (IndexedDB), never on our server.
const DB = 'medimitra', STORE = 'locker'
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' })
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})
const tx = async (mode, fn) => {
  const db = await open()
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), s = t.objectStore(STORE)
    const out = fn(s)
    t.oncomplete = () => res(out?.result ?? out)
    t.onerror = () => rej(t.error)
  })
}
export const listFiles = async () => (await tx('readonly', s => s.getAll())).sort((a, b) => b.date.localeCompare(a.date))
export const saveFile = rec => tx('readwrite', s => s.put(rec))
export const deleteFile = id => tx('readwrite', s => s.delete(id))

export const CATEGORIES = ['Lab report', 'Prescription', 'Scan or X-ray', 'Discharge summary', 'Bill or insurance', 'Vaccination', 'Other']

export function guessCategory(name) {
  const n = name.toLowerCase()
  if (/rx|prescri/.test(n)) return 'Prescription'
  if (/x-?ray|mri|ct|scan|usg|ultra|echo|ecg/.test(n)) return 'Scan or X-ray'
  if (/discharge/.test(n)) return 'Discharge summary'
  if (/bill|invoice|insur|claim|receipt/.test(n)) return 'Bill or insurance'
  if (/vacc|covid|immun/.test(n)) return 'Vaccination'
  if (/lab|report|test|cbc|hba1c|lipid|thyro|sugar|blood|urine/.test(n)) return 'Lab report'
  return 'Other'
}

export const fmtSize = b => b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`
