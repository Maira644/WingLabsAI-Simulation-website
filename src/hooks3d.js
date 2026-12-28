import { useEffect } from 'react'

// Cards, stat boxes and badges tilt toward the mouse (3D). One listener for the whole app, so every page gets it.
const SELECTOR = '.card-link, .stat, .badge, .tilt-3d'
const MAX_DEG = 7

export function useGlobalTilt() {
  useEffect(() => {
    const mq = window.matchMedia
    if (!mq || mq('(prefers-reduced-motion: reduce)').matches || !mq('(hover: hover)').matches) return undefined

    let raf = 0
    let current = null
    const reset = (el) => {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    const onMove = (e) => {
      const el = e.target.closest?.(SELECTOR)
      if (current && current !== el) { reset(current); current = null }
      if (!el || el.classList.contains('dt-tilt')) return
      current = el
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        el.style.setProperty('--ry', `${((px - 0.5) * MAX_DEG * 2).toFixed(2)}deg`)
        el.style.setProperty('--rx', `${(-(py - 0.5) * MAX_DEG * 2).toFixed(2)}deg`)
        el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
      })
    }
    const onLeave = () => { if (current) { reset(current); current = null } }

    document.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('blur', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointermove', onMove)
      window.removeEventListener('blur', onLeave)
    }
  }, [])
}
