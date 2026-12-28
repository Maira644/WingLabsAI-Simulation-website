import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import Plane3D from './Plane3D'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Late night session' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function HomeBanner({ user }) {
  const ref = useRef(null)
  const live = useMemo(() => {
    const mq = window.matchMedia
    return !!mq && !mq('(prefers-reduced-motion: reduce)').matches && mq('(hover: hover)').matches
  }, [])

  const onMove = (e) => {
    const el = ref.current
    if (!live || !el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3))
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3))
  }

  const first = (user.full_name || 'there').split(' ')[0]
  return (
    <section className="hb" ref={ref} onMouseMove={onMove}>
      <div className="hb-copy">
        <span className="hb-eyebrow">{greeting()}</span>
        <h1>Hello, <span>{first}</span></h1>
        <p>
          {user.active_today
            ? 'You have kept your streak alive today. Keep the momentum going!'
            : 'Read a lesson today to keep your streak going.'}
        </p>
        <div className="hb-chips">
          <span className="hb-chip amber"><Icon name="flame" size={16} /> {user.current_streak} day streak</span>
          <span className="hb-chip blue"><Icon name="star" size={16} /> {user.total_points} points</span>
          <span className="hb-chip violet"><Icon name="trophy" size={16} /> {user.level_name}</span>
        </div>
        <div className="row" style={{ marginTop: '1.1rem' }}>
          <Link className="btn" to="/courses">Continue learning <Icon name="arrowRight" size={18} /></Link>
          <Link className="btn btn-ghost" to="/detective"><Icon name="search" size={17} /> Try Detective Mode</Link>
        </div>
      </div>
      <Plane3D />
    </section>
  )
}
