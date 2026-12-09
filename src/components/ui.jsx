import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export const fmtDate = (iso, opts = { day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('en-IN', opts)
export const fmtTime = iso => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const relDay = iso => {
  const a = new Date(iso); a.setHours(0, 0, 0, 0)
  const b = new Date(); b.setHours(0, 0, 0, 0)
  const diff = Math.round((a - b) / 864e5)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1 && diff < 7) return a.toLocaleDateString('en-IN', { weekday: 'long' })
  return fmtDate(iso, { day: 'numeric', month: 'short', year: diff < -300 ? 'numeric' : undefined })
}
export const initials = name => name.replace(/^Dr\.?\s*/, '').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase()

export function Avatar({ name, tone = 0, size = 44 }) {
  return <div className={`avatar c${tone % 6}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{initials(name)}</div>
}

export function StatusPill({ status }) {
  const map = { improving: ['good', 'Improving'], normal: ['good', 'Normal'], watch: ['warn', 'Keep watch'], low: ['bad', 'Low'], high: ['bad', 'High'] }
  const [cls, label] = map[status] || ['blue', status]
  return <span className={`pill ${cls}`}>{label}</span>
}

export function Sparkline({ data, tone = 'improving', w = 120, h = 40 }) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * (w - 8) + 4, h - 6 - ((v - min) / span) * (h - 12)])
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ')
  return (
    <svg className={`c-${tone}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path className="spark-line" d={d} />
      <circle className="chart-dot" cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="4" strokeWidth="2.5" />
    </svg>
  )
}

// Trend chart with a shaded "normal range" band
export function TrendChart({ report, height = 190 }) {
  const W = 520, H = height, pad = { l: 38, r: 16, t: 18, b: 30 }
  const vals = report.history.map(h => h[1])
  const lo = Math.min(...vals, report.range[0]) * 0.92, hi = Math.max(...vals, report.range[1]) * 1.06
  const x = i => pad.l + (i / Math.max(1, vals.length - 1)) * (W - pad.l - pad.r)
  const y = v => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b)
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ')
  return (
    <svg className={`c-${report.status}`} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${report.name}, last ${vals.length} results: ${vals.join(', ')} ${report.unit}`}>
      <rect className="chart-band" x={pad.l} width={W - pad.l - pad.r} y={y(report.range[1])} height={Math.max(0, y(report.range[0]) - y(report.range[1]))} rx="8" />
      <text className="chart-label" x={W - pad.r - 6} y={y(report.range[1]) + 15} textAnchor="end">normal range</text>
      {[lo, (lo + hi) / 2, hi].map((v, i) => <text key={i} className="chart-axis" x={pad.l - 8} y={y(v) + 4} textAnchor="end">{v >= 10 ? Math.round(v) : v.toFixed(1)}</text>)}
      <path className="chart-fill" d={`${d} L${x(vals.length - 1)} ${H - pad.b} L${x(0)} ${H - pad.b} Z`} />
      <path className="chart-line" d={d} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {vals.map((v, i) => (
        <g key={i}>
          <circle className="chart-dot" cx={x(i)} cy={y(v)} r={i === vals.length - 1 ? 7 : 4.5} strokeWidth="3" />
          <text className="chart-value" x={x(i)} y={y(v) - 13} textAnchor="middle">{v}</text>
          <text className="chart-axis" x={x(i)} y={H - 8} textAnchor="middle">{fmtDate(report.history[i][0], { month: 'short', year: '2-digit' })}</text>
        </g>
      ))}
    </svg>
  )
}

export function RangeBar({ report }) {
  const v = report.history.at(-1)[1]
  const [a, b] = report.range
  const span = (b - a) || 1
  // low zone 2/8, normal 3/8, high 3/8 of the bar
  const pct = v < a ? Math.max(3, 25 - ((a - v) / span) * 25) : v <= b ? 25 + ((v - a) / span) * 37.5 : Math.min(97, 62.5 + ((v - b) / span) * 37.5)
  return (
    <div>
      <div className="range-bar" aria-hidden="true"><span /><span /><span /><div className="mark" style={{ left: `${pct}%` }} /></div>
      <div className="row between tiny faint"><span>Low</span><span>Normal {a} to {b}</span><span>High</span></div>
    </div>
  )
}

export function Sheet({ onClose, children, title }) {
  const ref = useRef(null)
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    ref.current?.querySelector('button, a, input')?.focus()
    return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" ref={ref} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        {title && <div className="row between" style={{ marginBottom: 'var(--space-md)' }}><h2 className="sheet-title">{title}</h2><button type="button" className="icon-btn sm" onClick={onClose} aria-label="Close"><X size={18} /></button></div>}
        {children}
      </div>
    </div>
  )
}

export function Toggle({ on, onChange, label }) {
  return <button type="button" className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={!!on} aria-label={label} />
}
