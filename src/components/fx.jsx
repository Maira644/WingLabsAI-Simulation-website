import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// A number that counts up to its value (and from the old value to a new one).
export function CountUp({ value, duration = 900 }) {
  const target = Number(value)
  const ok = Number.isFinite(target)
  const [n, setN] = useState(() => (ok && !reduced() ? 0 : target))
  const shown = useRef(n)
  shown.current = n

  useEffect(() => {
    if (!ok) return undefined
    if (reduced()) { setN(target); return undefined }
    const from = shown.current
    if (from === target) return undefined
    let raf = 0
    const t0 = performance.now()
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / duration)
      const eased = 1 - (1 - k) ** 3
      setN(from + (target - from) * eased)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ok, duration])

  return <>{ok ? Math.round(n) : value}</>
}

// A short burst of paper confetti over the page. It removes itself.
const COLORS = ['#f5c542', '#e5484d', '#60a5fa', '#5fe0aa', '#c4b5fd', '#f8fafc']
export function Confetti({ count = 34, duration = 3200 }) {
  const [alive, setAlive] = useState(() => !reduced())
  useEffect(() => {
    const t = setTimeout(() => setAlive(false), duration + 900)
    return () => clearTimeout(t)
  }, [duration])
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: `${(i * 29 + 7) % 100}%`,
    d: `${duration / 1000 - 0.8 + ((i * 7) % 10) / 8}s`,
    delay: `${((i * 11) % 9) / 10}s`,
    r: `${(i * 47) % 360}deg`,
    c: COLORS[i % COLORS.length],
    w: `${7 + (i % 4) * 2}px`,
  })), [count, duration])
  if (!alive) return null
  return createPortal(
    <div className="fx-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className="fx-bit" style={{ '--x': b.x, '--d': b.d, '--delay': b.delay, '--r': b.r, '--c': b.c, '--w': b.w }} />
      ))}
    </div>,
    document.body,
  )
}

// A year whose digits flip in one by one, like a time machine dial.
export function YearDigits({ year }) {
  return (
    <span className="tt-digits" aria-label={String(year)}>
      {String(year).split('').map((d, i) => <span key={`${i}-${d}`} style={{ '--i': i }} aria-hidden="true">{d}</span>)}
    </span>
  )
}

// A thin bar across the top while reading a lesson, with a little plane riding the end of it.
export function ReadingProgress() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const update = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      el?.style.setProperty('--rp', (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0).toFixed(4))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  return (
    <div className="fx-reading" ref={ref} aria-hidden="true">
      <i />
      <span />
    </div>
  )
}
