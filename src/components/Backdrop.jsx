import { useEffect, useRef } from 'react'

const Jet = () => (
  <svg viewBox="0 0 300 300" width="100%" height="100%" fill="currentColor" aria-hidden="true">
    <g transform="rotate(90 150 150)">
      <path d="M150 20C160 20 164 50 164 90L164 230C164 250 158 270 150 282C142 270 136 250 136 230L136 90C136 50 140 20 150 20Z" />
      <path d="M136 118L22 188L22 206L136 176Z" />
      <path d="M164 118L278 188L278 206L164 176Z" />
      <path d="M139 246L98 268L98 278L141 266Z" />
      <path d="M161 246L202 268L202 278L159 266Z" />
    </g>
  </svg>
)

// Animated 3D background for the whole app: drifting colour glows, a moving perspective grid floor,
// jets crossing the sky and a soft light that follows the mouse. Pure CSS, nothing to install.
export default function Backdrop() {
  const ref = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia
    if (!mq || mq('(prefers-reduced-motion: reduce)').matches || !mq('(hover: hover)').matches) return undefined
    const el = ref.current
    let raf = 0
    const onMove = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el?.style.setProperty('--cx', `${e.clientX}px`)
        el?.style.setProperty('--cy', `${e.clientY}px`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove) }
  }, [])

  return (
    <div className="bd" ref={ref} aria-hidden="true">
      <i className="bd-orb o1" />
      <i className="bd-orb o2" />
      <i className="bd-orb o3" />
      <i className="bd-orb o4" />
      <div className="bd-horizon"><div className="bd-grid" /></div>
      <div className="bd-fly f1"><i /><span><Jet /></span></div>
      <div className="bd-fly f2"><i /><span><Jet /></span></div>
      <div className="bd-glow" />
    </div>
  )
}
