import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { timeTravel } from '../api/api'
import { useAuth } from '../context/AuthContext'
import { useAsync, useDocumentTitle } from '../hooks'
import { Async, ErrorBox, LanguageToggle, PageHeader } from '../components/ui'
import Markdown from '../components/Markdown'
import Icon from '../components/Icon'
import { DEFAULT_LANGUAGE, TIME_TRAVEL_ANSWER_CHARACTER_LIMIT } from '../config'
import { Confetti, CountUp, YearDigits } from '../components/fx'
import './timetravel.css'

const iconProps = (size = 15) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  style: { flexShrink: 0 },
})

const Icons = {
  Plane: ({ size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
      <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  ),
  Heart: ({ filled }) => (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill={filled ? '#fb7185' : 'none'}
      stroke={filled ? '#fb7185' : 'var(--muted)'}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
  Cloud: () => (
    <svg {...iconProps(15)}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </svg>
  ),
  FileText: () => (
    <svg {...iconProps(15)}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  Search: () => (
    <svg {...iconProps(15)}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Flag: () => (
    <svg {...iconProps(15)}>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  ),
  Check: () => (
    <svg {...iconProps(13)}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Info: () => (
    <svg {...iconProps(15)}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg {...iconProps(15)}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
}

// Converts "hot-mountain-1948" -> { name: "Hot Mountain", year: "1948" }
function parseScenario(id = '') {
  const parts = String(id).split('-')
  const last = parts[parts.length - 1]
  const hasYear = /^\d{4}$/.test(last)
  const year = hasYear ? last : null
  const words = hasYear ? parts.slice(0, -1) : parts
  const name = words
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ')
  return { name: name || id, year }
}

// Minimal aviation-tech schematic SVG (no spoilers, strictly depicts the scenario facts)
function ScenarioDiagram({ scenarioId = '', title = '', story = '', weather = '' }) {
  const key = `${scenarioId} ${title} ${story} ${weather}`.toLowerCase()

  let svgContent = null
  let caption = ''

  if (key.includes('mountain') || key.includes('1948')) {
    caption = 'Flight path schematic · High-elevation runway & obstacle'
    svgContent = (
      <>
        <path
          d="M0 132 L78 58 L138 106 L210 38 L292 108 L368 62 L458 132"
          fill="rgba(59, 130, 246, 0.06)"
          stroke="rgba(96, 165, 250, 0.25)"
          strokeWidth="1.2"
        />
        <circle cx="510" cy="34" r="10" fill="rgba(245, 185, 66, 0.14)" stroke="rgba(245, 185, 66, 0.55)" strokeWidth="1.2" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180
          return (
            <line
              key={deg}
              x1={510 + Math.cos(rad) * 14}
              y1={34 + Math.sin(rad) * 14}
              x2={510 + Math.cos(rad) * 18}
              y2={34 + Math.sin(rad) * 18}
              stroke="rgba(245, 185, 66, 0.45)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          )
        })}
        <line x1="28" y1="132" x2="472" y2="132" stroke="#60a5fa" strokeWidth="2.2" />
        <line x1="40" y1="132" x2="460" y2="132" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="10 10" />
        <line x1="28" y1="112" x2="28" y2="132" stroke="rgba(156, 196, 255, 0.4)" strokeWidth="1" />
        <text x="34" y="122" fill="rgba(156, 196, 255, 0.65)" fontSize="9.5" fontFamily="monospace">ELEV: HIGH</text>
        <path
          d="M 110 124 L 310 124 Q 395 124 475 94"
          fill="none"
          stroke="#9cc4ff"
          strokeWidth="1.6"
          strokeDasharray="5 5"
        />
        <g transform="translate(215, 114) rotate(-4) scale(0.9)">
          <path
            d="M28 6 L16 6 L10 0 L6 0 L9 6 L2 6 L0 3 L-2 3 L-1 8 L-2 10 L0 10 L2 9 L9 9 L6 15 L10 15 L16 9 L28 9 Q31 9 31 7.5 Q31 6 28 6 Z"
            fill="#9cc4ff"
          />
        </g>
        {[484, 504, 524, 544].map((x, i) => {
          const h = i % 2 === 0 ? 48 : 38
          return (
            <g key={x} transform={`translate(${x}, 132)`}>
              <line x1="0" y1="0" x2="0" y2={-h * 0.28} stroke="rgba(125, 211, 252, 0.5)" strokeWidth="1.5" />
              <polygon
                points={`0,${-h} -10,${-h * 0.28} 10,${-h * 0.28}`}
                fill="rgba(56, 189, 248, 0.14)"
                stroke="#7dd3fc"
                strokeWidth="1.2"
              />
            </g>
          )
        })}
        <text x="480" y="148" fill="rgba(125, 211, 252, 0.65)" fontSize="9" fontFamily="monospace">OBSTACLES</text>
      </>
    )
  } else if (key.includes('frost') || key.includes('ice') || key.includes('wing') || key.includes('1942')) {
    caption = 'Wing cross-section schematic · Surface condition'
    svgContent = (
      <>
        <path d="M 40 58 Q 220 34 520 56" fill="none" stroke="rgba(156, 196, 255, 0.3)" strokeWidth="1.2" strokeDasharray="6 6" />
        <path d="M 40 82 Q 220 56 520 78" fill="none" stroke="rgba(156, 196, 255, 0.3)" strokeWidth="1.2" strokeDasharray="6 6" />
        <path d="M 40 108 Q 220 116 520 104" fill="none" stroke="rgba(156, 196, 255, 0.22)" strokeWidth="1.2" strokeDasharray="6 6" />
        <path
          d="M 155 88 C 195 54, 290 50, 405 84 C 310 98, 200 102, 155 88 Z"
          fill="rgba(59, 130, 246, 0.14)"
          stroke="#9cc4ff"
          strokeWidth="1.8"
        />
        <path
          d="M 162 84 L 172 74 L 182 78 L 194 67 L 208 71 L 222 62 L 236 66"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text x="155" y="128" fill="rgba(125, 211, 252, 0.65)" fontSize="9.5" fontFamily="monospace">AIRFOIL · FROSTED SURFACE</text>
      </>
    )
  } else if (key.includes('runway') || key.includes('ditch') || key.includes('touch') || key.includes('overrun') || key.includes('1949')) {
    caption = 'Landing profile schematic · Touchdown & runway end'
    svgContent = (
      <>
        <line x1="28" y1="126" x2="452" y2="126" stroke="#60a5fa" strokeWidth="2.2" />
        <line x1="40" y1="126" x2="440" y2="126" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="10 10" />
        <line x1="240" y1="112" x2="240" y2="136" stroke="rgba(245, 185, 66, 0.55)" strokeWidth="1" strokeDasharray="3 3" />
        <text x="202" y="148" fill="rgba(245, 185, 66, 0.8)" fontSize="9" fontFamily="monospace">50% RUNWAY</text>
        <path
          d="M452 126 L474 148 L524 148 L544 126"
          fill="rgba(56, 189, 248, 0.08)"
          stroke="#7dd3fc"
          strokeWidth="1.5"
        />
        <text x="484" y="141" fill="rgba(125, 211, 252, 0.7)" fontSize="9" fontFamily="monospace">DITCH</text>
        {[46, 98].map((x) => (
          <g key={x} opacity="0.6">
            <line x1={x} y1="42" x2={x + 42} y2="42" stroke="#7dd3fc" strokeWidth="1.3" strokeLinecap="round" />
            <polyline points={`${x + 36},38 ${x + 42},42 ${x + 36},46`} fill="none" stroke="#7dd3fc" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        <text x="46" y="32" fill="rgba(125, 211, 252, 0.65)" fontSize="8.5" fontFamily="monospace">TAILWIND</text>
        <path
          d="M 38 66 L 240 120 L 468 120"
          fill="none"
          stroke="#9cc4ff"
          strokeWidth="1.7"
          strokeDasharray="6 4"
        />
        <circle cx="240" cy="120" r="4" fill="#f5b942" />
        <g transform="translate(115, 78) rotate(13) scale(0.9)">
          <path
            d="M28 6 L16 6 L10 0 L6 0 L9 6 L2 6 L0 3 L-2 3 L-1 8 L-2 10 L0 10 L2 9 L9 9 L6 15 L10 15 L16 9 L28 9 Q31 9 31 7.5 Q31 6 28 6 Z"
            fill="#9cc4ff"
          />
        </g>
      </>
    )
  } else if (key.includes('climb') || key.includes('1940')) {
    caption = 'Climb profile schematic · Expected vs. actual path'
    svgContent = (
      <>
        <line x1="28" y1="132" x2="532" y2="132" stroke="#60a5fa" strokeWidth="1.8" />
        <path d="M 60 130 L 420 34" fill="none" stroke="rgba(156, 196, 255, 0.35)" strokeWidth="1.4" strokeDasharray="6 6" />
        <path d="M 60 130 L 450 92" fill="none" stroke="#9cc4ff" strokeWidth="1.8" />
        <text x="350" y="34" fill="rgba(156, 196, 255, 0.55)" fontSize="9" fontFamily="monospace">NORMAL CLIMB</text>
        <text x="360" y="114" fill="#9cc4ff" fontSize="9" fontFamily="monospace">ACTUAL PATH</text>
      </>
    )
  } else {
    caption = 'Flight briefing schematic · Incident overview'
    svgContent = (
      <>
        <line x1="28" y1="126" x2="532" y2="126" stroke="rgba(96, 165, 250, 0.45)" strokeWidth="1.8" />
        <path
          d="M 50 112 Q 240 42 510 92"
          fill="none"
          stroke="#9cc4ff"
          strokeWidth="1.6"
          strokeDasharray="6 5"
        />
        <g transform="translate(260, 66) rotate(2) scale(0.95)">
          <path
            d="M28 6 L16 6 L10 0 L6 0 L9 6 L2 6 L0 3 L-2 3 L-1 8 L-2 10 L0 10 L2 9 L9 9 L6 15 L10 15 L16 9 L28 9 Q31 9 31 7.5 Q31 6 28 6 Z"
            fill="#9cc4ff"
          />
        </g>
        <circle cx="280" cy="79" r="34" fill="none" stroke="rgba(245, 185, 66, 0.28)" strokeWidth="1" strokeDasharray="4 4" />
        <text x="38" y="145" fill="rgba(156, 196, 255, 0.6)" fontSize="9" fontFamily="monospace">FLIGHT PATH · CHECK CLUES BELOW</text>
      </>
    )
  }

  return (
    <div
      style={{
        borderRadius: 12,
        background: 'rgba(10, 14, 31, 0.52)',
        border: '1px solid rgba(56, 189, 248, 0.2)',
        padding: '.85rem 1rem .65rem',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 560 158"
        style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 170 }}
        role="img"
        aria-label={caption}
      >
        <defs>
          <pattern id="wl-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(96, 165, 250, 0.05)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="560" height="158" fill="url(#wl-grid)" />
        {svgContent}
      </svg>
      <div
        className="muted"
        style={{
          fontSize: '.72rem',
          letterSpacing: '.06em',
          textTransform: 'uppercase',
          marginTop: '.4rem',
          textAlign: 'right',
          opacity: 0.75,
        }}
      >
        {caption}
      </div>
    </div>
  )
}

const NOW = new Date().getFullYear()
const JUMP_MS = 3200
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const PinIcon = ({ on }) => (
  <svg {...iconProps(15)} fill={on ? 'currentColor' : 'none'}>
    <path d="M12 17v5" />
    <path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z" />
  </svg>
)

const weatherKind = (text = '') => {
  const s = String(text).toLowerCase()
  if (/(snow|ice|icing|frost|freez|sleet|hail)/.test(s)) return 'snow'
  if (/(rain|storm|thunder|shower|drizzle)/.test(s)) return 'rain'
  if (/(fog|mist|haze|low visib|overcast|cloud)/.test(s)) return 'fog'
  if (/(wind|gust|gale|breez|crosswind|turbul)/.test(s)) return 'wind'
  return 'clear'
}

/* ------------------------------------------------------------------ the time jump */

// Full-screen trip through a time tunnel. While the case is still being fetched it "calibrates"
// (flickering years); as soon as the destination year is known it counts down to it.
function TimeJump({ from, to, mode = 'go', title = '', onDone }) {
  const [shown, setShown] = useState(from)
  const [phase, setPhase] = useState('charging')
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const finished = useRef(false)
  const reduce = useMemo(() => reducedMotion(), [])

  const finish = () => {
    if (finished.current) return
    finished.current = true
    doneRef.current?.()
  }

  useEffect(() => {
    if (to != null) return undefined
    const t = setInterval(() => setShown(from - Math.floor(Math.random() * 90)), 90)
    return () => clearInterval(t)
  }, [to, from])

  useEffect(() => {
    if (to == null) return undefined
    if (reduce) {
      setShown(to); setPhase('arrived')
      const t = setTimeout(finish, 800)
      return () => clearTimeout(t)
    }
    setPhase('jumping')
    const t0 = performance.now()
    let raf = 0
    let timer = 0
    const tick = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / JUMP_MS))
      const e = k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2
      setShown(Math.round(from + (to - from) * e))
      if (k < 1) raf = requestAnimationFrame(tick)
      else { setPhase('arrived'); timer = setTimeout(finish, 1200) }
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, from, reduce])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape' && to != null) finish() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to])

  const span = to == null ? 0 : from - to
  const progress = span === 0 ? 1 : Math.max(0, Math.min(1, (from - shown) / span))
  const label = mode === 'return'
    ? (phase === 'arrived' ? 'Welcome back' : 'Returning to the present')
    : phase === 'charging' ? 'Calibrating temporal coordinates…'
      : phase === 'jumping' ? 'Travelling back through time'
        : 'You have arrived'

  return createPortal(
    <div
      className={`tj tj-${phase} ${mode === 'return' ? 'tj-return' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Time jump"
      onClick={() => { if (to != null) finish() }}
    >
      <div className="tj-rays" />
      <div className="tj-tunnel" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--i': i }} />)}
      </div>
      <div className="tj-core">
        <div className="tj-label">{label}</div>
        <div className="tj-year" aria-live="off">{shown}</div>
        <div className="tj-dest">{phase === 'arrived' && mode !== 'return' ? title : phase === 'charging' ? 'Locking destination…' : '\u00a0'}</div>
      </div>
      <div className="tj-track" aria-hidden="true">
        <span>{mode === 'return' ? from : NOW}</span>
        <div><i style={{ width: `${progress * 100}%` }}><b><Icons.Plane size={16} /></b></i></div>
        <span>{mode === 'return' ? NOW : (to ?? '????')}</span>
      </div>
      {to != null && <div className="tj-skip">Click anywhere to skip</div>}
      <div className="tj-flash" />
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ the case */

function Weather({ text }) {
  const kind = weatherKind(text)
  return (
    <div className={`ttv-wx ${kind}`}>
      <div className="ttv-wx-fx" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i }} />)}
      </div>
      <span className="ttv-wx-ico" aria-hidden="true"><Icons.Cloud /></span>
      <span><strong>Weather:</strong> {text}</span>
    </div>
  )
}

function Bar({ pct, safe }) {
  const [w, setW] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setW(pct), 250)
    return () => clearTimeout(t)
  }, [pct])
  return <div className="ttv-bar"><i className={safe ? 'ok' : ''} style={{ width: `${w}%` }} /></div>
}

// A dial that swings to the score. Red, amber and green zones, like an old cockpit instrument.
const polar = (f, r) => {
  const a = Math.PI * (1 - f)
  return [100 + r * Math.cos(a), 100 - r * Math.sin(a)]
}
const arc = (f1, f2, r = 80) => {
  const [x1, y1] = polar(f1, r)
  const [x2, y2] = polar(f2, r)
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}
function Gauge({ score }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setV(Math.max(0, Math.min(100, Number(score) || 0))), 200)
    return () => clearTimeout(t)
  }, [score])
  return (
    <div className="ttv-gauge-wrap">
      <svg viewBox="0 0 200 118" className="ttv-gauge" role="img" aria-label={`Score ${score} out of 100`}>
        <path d={arc(0, 1, 88)} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
        <path d={arc(0, 0.4)} fill="none" stroke="#e5484d" strokeWidth="12" strokeLinecap="butt" />
        <path d={arc(0.4, 0.7)} fill="none" stroke="#f59e0b" strokeWidth="12" />
        <path d={arc(0.7, 1)} fill="none" stroke="#1fa971" strokeWidth="12" />
        {Array.from({ length: 11 }, (_, i) => {
          const [x1, y1] = polar(i / 10, 68)
          const [x2, y2] = polar(i / 10, 62)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.5)" strokeWidth="1.5" />
        })}
        <g className="ttv-needle" style={{ transform: `rotate(${-90 + v * 1.8}deg)` }}>
          <polygon points="97,100 103,100 100,28" fill="#f8fafc" />
        </g>
        <circle cx="100" cy="100" r="8" fill="#0d1329" stroke="#f5b942" strokeWidth="3" />
      </svg>
      <div className="ttv-gauge-score"><CountUp value={score} /><small>/100</small></div>
    </div>
  )
}

function Result({ r, year }) {
  const safe = !!r.accident_prevented
  return (
    <section className={`card ttv-result ${safe ? 'safe' : 'unsafe'}`}>
      {safe && <Confetti count={34} />}
      <div className="ttv-result-head">
        <h3>Attempt {r.attempt_number}</h3>
        <span className={`ttv-verdict ${safe ? 'safe' : 'unsafe'}`}>{safe ? 'TIMELINE ALTERED' : 'TIMELINE UNCHANGED'}</span>
      </div>

      <div className="ttv-result-grid">
        <Gauge score={r.score} />
        <div className="ttv-subs">
          {[
            ['Cause', r.cause_score, 40],
            ['Solutions', r.solution_score, 40],
            ['Reasoning', r.reasoning_score, 20],
          ].map(([l, v, max]) => {
            const pct = Math.max(0, Math.min(100, (Number(v) / max) * 100))
            return (
              <div key={l} className="ttv-sub">
                <div className="row row-between small"><span className="muted">{l}</span><strong>{v}/{max}</strong></div>
                <Bar pct={pct} safe={safe} />
              </div>
            )
          })}
        </div>
      </div>

      {safe && (
        <div className="ttv-news">
          <div className="ttv-news-top"><span>THE DAILY SKY</span><span>SPECIAL EDITION · {year}</span></div>
          <div className="ttv-news-head">DISASTER AVERTED!</div>
          <div className="ttv-news-sub">Mystery traveller's quick thinking saves the flight</div>
        </div>
      )}

      <div style={{ textAlign: 'left' }}>
        <Markdown>{r.feedback}</Markdown>
      </div>

      {r.missed_points?.length > 0 && (
        <div className="ttv-missed">
          <strong>What you missed</strong>
          <ul>{r.missed_points.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      {r.session_finished && (
        <div className="ttv-declassified">
          <span className="ttv-declassified-stamp">DECLASSIFIED</span>
          <div className="ttv-declassified-title"><Icons.Info /> What really happened</div>
          <p>{r.actual_cause}</p>
          {r.recommended_solutions?.length > 0 && (
            <ul>{r.recommended_solutions.map((s, i) => <li key={i}>{s}</li>)}</ul>
          )}
        </div>
      )}
    </section>
  )
}

function Case({ session, onDone }) {
  const { refresh } = useAuth()
  const [answer, setAnswer] = useState('')
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE)
  const [mode, setMode] = useState('text')
  const [results, setResults] = useState([])
  const [left, setLeft] = useState(session.attempts_left)
  const [maxAttempts] = useState(session.attempts_left || 3)
  const [finished, setFinished] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [recording, setRecording] = useState(false)
  const [pinned, setPinned] = useState(() => new Set())
  const recorder = useRef(null)

  useEffect(() => () => recorder.current?.stream?.getTracks().forEach((t) => t.stop()), [])

  const togglePin = (i) => setPinned((prev) => {
    const next = new Set(prev)
    if (next.has(i)) next.delete(i); else next.add(i)
    return next
  })

  const toggleRecord = async () => {
    if (recording) { recorder.current.stop(); return }
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks = []
      const rec = new MediaRecorder(stream)
      rec.ondataavailable = (e) => chunks.push(e.data)
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); setRecording(false); setBusy(true)
        try {
          const { text } = await timeTravel.transcribe(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
          setAnswer((a) => (a ? `${a} ${text}` : text)); setMode('voice')
        } catch (e) { setError(e) } finally { setBusy(false) }
      }
      recorder.current = rec; rec.start(); setRecording(true)
    } catch { setError(new Error('Microphone not available. You can type your answer instead.')) }
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const r = await timeTravel.attempt(session.session_id, { answer: answer.trim(), language, input_mode: mode })
      setResults((x) => [...x, r]); setLeft(r.attempts_left); setFinished(r.session_finished); setAnswer(''); setMode('text')
      refresh().catch(() => {})
    } catch (err) { setError(err) } finally { setBusy(false) }
  }

  const rewritten = results.some((r) => r.accident_prevented)
  const typed = answer.trim().length
  const tapePct = Math.min(100, (answer.length / TIME_TRAVEL_ANSWER_CHARACTER_LIMIT) * 100)
  const minPct = (20 / TIME_TRAVEL_ANSWER_CHARACTER_LIMIT) * 100

  return (
    <div className={`ttv ttv-era ${rewritten ? 'rewritten' : ''}`}>
      <div className="ttv-grain" aria-hidden="true" />
      <div className="ttv-vignette" aria-hidden="true" />
      <div className="ttv-case">
        {/* Arrival: where and when you are */}
        <div className="card tt-hero ttv-arrival ttv-dev" style={{ '--d': 0 }}>
          <span className="ttv-arrived-stamp">ARRIVED</span>
          {rewritten && <span className="ttv-altered-stamp">TIMELINE ALTERED</span>}
          <div className="ttv-arrival-label">You have travelled to</div>
          <div className="ttv-year"><YearDigits year={session.year} /></div>
          <h2>{session.title}</h2>
          <div className="row" style={{ justifyContent: 'center', gap: '.6rem' }}>
            <span className="row" style={{ gap: '.3rem' }} aria-label={`${left} attempts left`}>
              {Array.from({ length: maxAttempts }, (_, i) => (
                <span key={i} className={`ttv-heart ${i < left ? 'on' : 'off'}`}><Icons.Heart filled={i < left} /></span>
              ))}
            </span>
            <span className="muted small" style={{ fontWeight: 500 }}>{left} {left === 1 ? 'attempt' : 'attempts'} left</span>
          </div>
        </div>

        {/* The Case: a telegram on old paper */}
        <section className="ttv-paper ttv-dev" style={{ '--d': 1 }}>
          <div className="ttv-paper-head"><span>URGENT TELEGRAM · AIR SAFETY BOARD</span><span>{session.year}</span></div>
          <style>{`.case-story .md { margin: 0; max-width: none; }`}</style>
          <div className="case-story"><Markdown>{session.story}</Markdown></div>
        </section>

        {/* Radar screen + weather */}
        <section className="ttv-dev" style={{ '--d': 2 }}>
          <div className="ttv-crt">
            <span className="ttv-live"><i /> LIVE FEED · {session.year}</span>
            <ScenarioDiagram
              scenarioId={session.scenario_id}
              title={session.title}
              story={session.story}
              weather={session.weather}
            />
          </div>
          <Weather text={session.weather} />
        </section>

        {/* Clues you can pin */}
        <section className="ttv-evidence ttv-dev" style={{ '--d': 3 }}>
          <div className="ttv-section-title"><Icons.Search /> Recovered evidence <em>Tap a clue to pin it to your notes</em></div>
          <div className="ttv-clues">
            {session.clues.map((c, i) => {
              const on = pinned.has(i)
              return (
                <button
                  type="button"
                  key={i}
                  className={`ttv-clue ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  onClick={() => togglePin(i)}
                  style={{ '--i': i }}
                >
                  <span className="ttv-clue-no">{i + 1}</span>
                  <span className="ttv-clue-text">{c}</span>
                  <span className="ttv-clue-pin"><PinIcon on={on} /><em>{on ? 'Pinned' : 'Pin'}</em></span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Orders */}
        <section className="ttv-orders ttv-dev" style={{ '--d': 4 }}>
          <span className="ttv-seal" aria-hidden="true"><Icons.Flag /></span>
          <div>
            <div className="ttv-section-title" style={{ margin: 0 }}>Your mission</div>
            <p>{session.task}</p>
          </div>
        </section>

        {/* What happened so far */}
        {results.map((r) => <Result key={r.id} r={r} year={session.year} />)}

        {/* The terminal */}
        {!finished ? (
          <form className="ttv-console ttv-dev" onSubmit={submit} style={{ '--d': 5 }}>
            <div className="ttv-console-head">
              <span className="ttv-leds" aria-hidden="true">
                <i className={typed >= 20 ? 'g on' : 'g'} />
                <i className={recording || busy ? 'a on blink' : 'a'} />
                <i className={error ? 'r on' : 'r'} />
              </span>
              <h3>Time machine terminal</h3>
              <span className="ttv-count">{answer.length}/{TIME_TRAVEL_ANSWER_CHARACTER_LIMIT}</span>
            </div>

            {pinned.size > 0 && (
              <ul className="ttv-pins" aria-label="Pinned clues">
                {[...pinned].sort((a, b) => a - b).map((i) => (
                  <li key={i}><b>Clue {i + 1}</b> {session.clues[i]}</li>
                ))}
              </ul>
            )}

            <p className="muted small" style={{ margin: 0 }}>
              Explain the cause and how you would prevent it (at least 20 characters).
            </p>
            <textarea
              className="ttv-type"
              required
              minLength={20}
              maxLength={TIME_TRAVEL_ANSWER_CHARACTER_LIMIT}
              placeholder="What went wrong, and what will you do?"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={busy}
            />
            <div className="ttv-tape" aria-hidden="true">
              <i style={{ width: `${tapePct}%` }} />
              <b style={{ left: `${minPct}%` }} />
            </div>
            {error && <ErrorBox error={error} />}
            <div className="row row-between" style={{ gap: '.75rem' }}>
              <div className="row" style={{ gap: '.6rem' }}>
                <LanguageToggle value={language} onChange={setLanguage} />
                {typeof MediaRecorder !== 'undefined' && (
                  <button
                    type="button"
                    className={`btn btn-small ${recording ? 'btn-danger rec-pulse' : 'btn-ghost'}`}
                    disabled={busy && !recording}
                    onClick={toggleRecord}
                  >
                    <Icon name="mic" size={16} />
                    {recording ? 'Stop recording' : 'Speak'}
                    {recording && <span className="ttv-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
                  </button>
                )}
              </div>
              <button className="ttv-lever" disabled={busy || typed < 20}>
                {busy ? 'Rewriting history…' : 'Alter the timeline'}
              </button>
            </div>
          </form>
        ) : (
          <div className="row">
            <button className="ttv-return" onClick={onDone}>
              <Icons.ArrowLeft /> Return to {NOW}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ the lobby */

function Dial() {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="100" cy="100" r="96" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="84" strokeWidth="1" strokeDasharray="2 5" />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5 * Math.PI) / 180
        const long = i % 6 === 0
        const r1 = long ? 76 : 80
        return (
          <line key={i} strokeWidth={long ? 2 : 1} strokeLinecap="round"
            x1={100 + Math.cos(a) * r1} y1={100 + Math.sin(a) * r1}
            x2={100 + Math.cos(a) * 90} y2={100 + Math.sin(a) * 90} />
        )
      })}
      {[['1940', 100, 62], ['1944', 138, 104], ['1948', 100, 146], ['1952', 62, 104]].map(([t, x, y]) => (
        <text key={t} x={x} y={y} fill="currentColor" stroke="none" fontSize="11" fontFamily="monospace" textAnchor="middle">{t}</text>
      ))}
    </svg>
  )
}

function Hero() {
  const ref = useRef(null)
  const live = useMemo(() => !reducedMotion() && !!window.matchMedia?.('(hover: hover)').matches, [])
  const move = (e) => {
    const el = ref.current
    if (!live || !el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3))
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3))
  }
  return (
    <div className="ttv-hero" ref={ref} onMouseMove={move}>
      <div className="ttv-portal" aria-hidden="true">
        <div className="ttv-pillar" />
        <div className="ttv-ring r1"><Dial /></div>
        <div className="ttv-ring r2"><Dial /></div>
        <div className="ttv-orb" />
        {Array.from({ length: 16 }, (_, i) => <i key={i} className="ttv-spark" style={{ '--i': i }} />)}
      </div>
      <div className="ttv-hero-copy">
        <span className="ttv-eyebrow">Temporal flight school</span>
        <h1 className="ttv-title">Time Travel</h1>
        <p className="ttv-lead">Step into the cockpit of history. Find out what went wrong, then stop the accident before it happens.</p>
        <ol className="ttv-steps">
          <li><b>1</b> Travel back</li>
          <li><b>2</b> Study the clues</li>
          <li><b>3</b> Alter the timeline</li>
        </ol>
      </div>
    </div>
  )
}

export default function TimeTravel() {
  useDocumentTitle('Time Travel')
  const topics = useAsync(() => timeTravel.topics(), [])
  const history = useAsync(() => timeTravel.history(), [])
  const [session, setSession] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState(null)
  const [jump, setJump] = useState(null)   // { mode: 'go' | 'return', from, to, session, title }

  const start = async (topic) => {
    setBusy(topic); setError(null)
    setJump({ mode: 'go', from: NOW, to: null, session: null, title: '' })
    try {
      const s = await timeTravel.start(topic)
      const year = Number(s.year)
      setJump({ mode: 'go', from: NOW, to: Number.isFinite(year) ? year : NOW - 80, session: s, title: s.title })
    } catch (e) { setError(e); setJump(null) } finally { setBusy('') }
  }

  const goHome = () => { setJump({ mode: 'return', from: Number(session?.year) || NOW - 80, to: NOW, session: null, title: '' }) }

  const jumpDone = () => {
    if (!jump) return
    if (jump.mode === 'go') setSession(jump.session)
    else { setSession(null); history.reload() }
    setJump(null)
  }

  const overlay = jump && <TimeJump from={jump.from} to={jump.to} mode={jump.mode} title={jump.title} onDone={jumpDone} />

  if (session) {
    return (
      <>
        {overlay}
        <div className="row row-between" style={{ margin: '0 auto 1.25rem', maxWidth: 1000 }}>
          <div>
            <h1 style={{ marginBottom: '.2rem' }}>Time Travel</h1>
            <p className="muted small" style={{ margin: 0 }}>Find out why it happened and stop it.</p>
          </div>
          <button className="btn btn-ghost btn-small" onClick={() => { setSession(null); history.reload() }}>
            <Icons.ArrowLeft /> All cases
          </button>
        </div>
        <Case session={session} onDone={goHome} />
      </>
    )
  }

  return (
    <div className="ttv">
      {overlay}
      <Hero />

      {error && <ErrorBox error={error} />}

      <h2 className="ttv-h"><span>✈</span> Choose your destination</h2>

      <Async state={topics}>{(list) => (
        <div className="ttv-tickets">
          {list.map((t, idx) => (
            <div key={t.topic} className="ttv-ticket tilt-3d" style={{ '--i': idx }}>
              <div className="ttv-ticket-main">
                <div className="ttv-ticket-top">
                  <span className="ttv-route">{NOW} <Icons.Plane size={12} /> ????</span>
                  <span className="ttv-gate">GATE {idx + 1}</span>
                </div>
                <h3>{t.title}</h3>
                <div className="ttv-ticket-sub">Historical aviation case</div>
                <div className="ttv-barcode" aria-hidden="true" />
                <button className="ttv-board" disabled={!!busy} onClick={() => start(t.topic)}>
                  <Icons.Plane size={15} />
                  {busy === t.topic ? 'Boarding…' : 'Board the time machine'}
                </button>
              </div>
              <div className="ttv-ticket-stub" aria-hidden="true">BOARDING PASS</div>
            </div>
          ))}
        </div>
      )}</Async>

      {/* Recent attempts table */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', maxWidth: 1320, margin: '2rem auto .85rem' }}>
        <h2 style={{ margin: 0 }}>My recent attempts</h2>
      </div>

      <Async state={history}>{(h) => h.length === 0 ? (
        <p className="muted" style={{ maxWidth: 1320, margin: '0 auto' }}>No attempts yet.</p>
      ) : (
        <div
          className="card"
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            overflowX: 'auto',
            padding: '0.75rem 1.35rem 1rem',
          }}
        >
          <table className="simple" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 6px' }}>
            <thead>
              <tr>
                <th style={{ fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', paddingBottom: '.55rem', border: 0 }}>
                  Case
                </th>
                <th style={{ width: 190, fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', paddingBottom: '.55rem', border: 0 }}>
                  Score
                </th>
                <th style={{ width: 160, fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', paddingBottom: '.55rem', border: 0 }}>
                  Status
                </th>
                <th style={{ width: 120, textAlign: 'right', fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', paddingBottom: '.55rem', border: 0 }}>
                  Date
                </th>
              </tr>
            </thead>
            <tbody>
              {h.slice(0, 10).map((a) => {
                const { name, year } = parseScenario(a.scenario_id)
                const safe = !!a.accident_prevented
                const pct = Math.max(0, Math.min(100, Number(a.score) || 0))
                const rowBg = safe
                  ? 'linear-gradient(90deg, rgba(31, 169, 113, 0.14) 0%, rgba(31, 169, 113, 0.04) 100%)'
                  : 'rgba(255, 255, 255, 0.025)'
                const cellBorder = safe
                  ? '1px solid rgba(31, 169, 113, 0.35)'
                  : '1px solid rgba(255, 255, 255, 0.06)'

                return (
                  <tr key={a.id}>
                    <td
                      style={{
                        background: rowBg,
                        borderTop: cellBorder,
                        borderBottom: cellBorder,
                        borderLeft: safe ? '3px solid var(--green)' : cellBorder,
                        borderTopLeftRadius: 10,
                        borderBottomLeftRadius: 10,
                        padding: '0.85rem 0.9rem',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500, fontSize: '.94rem' }}>{name}</span>
                        {year && (
                          <span
                            className="pill"
                            style={{
                              fontSize: '.7rem',
                              padding: '.1rem .5rem',
                              fontWeight: 600,
                              color: '#f5b942',
                              borderColor: 'rgba(245, 185, 66, 0.35)',
                              background: 'rgba(245, 185, 66, 0.1)',
                            }}
                          >
                            {year}
                          </span>
                        )}
                      </div>
                    </td>

                    <td
                      style={{
                        background: rowBg,
                        borderTop: cellBorder,
                        borderBottom: cellBorder,
                        padding: '0.85rem 0.75rem',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '.9rem', color: safe ? '#5fe0aa' : 'var(--text)' }}>
                          {pct}/100
                        </span>
                        <div
                          style={{
                            width: 110,
                            height: 4,
                            borderRadius: 999,
                            background: 'rgba(255, 255, 255, 0.08)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              borderRadius: 999,
                              background: safe
                                ? 'linear-gradient(90deg, #1fa971, #5fe0aa)'
                                : 'rgba(148, 163, 184, 0.45)',
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td
                      style={{
                        background: rowBg,
                        borderTop: cellBorder,
                        borderBottom: cellBorder,
                        padding: '0.85rem 0.75rem',
                      }}
                    >
                      <span
                        className={`pill ${safe ? 'green' : 'blue'}`}
                        style={{ fontSize: '.76rem', padding: '.2rem .65rem' }}
                      >
                        {safe ? 'Prevented' : 'Not prevented'}
                      </span>
                    </td>

                    <td
                      className="muted small"
                      style={{
                        background: rowBg,
                        borderTop: cellBorder,
                        borderBottom: cellBorder,
                        borderRight: cellBorder,
                        borderTopRightRadius: 10,
                        borderBottomRightRadius: 10,
                        padding: '0.85rem 0.9rem',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {new Date(a.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}</Async>
    </div>
  )
}
