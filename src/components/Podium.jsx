import Icon from './Icon'
import { CountUp } from './fx'

// The top three learners standing on a 3D podium: 2nd, 1st, 3rd.
const ORDER = [1, 0, 2]
const META = [
  { place: 1, cls: 'gold', label: '1st' },
  { place: 2, cls: 'silver', label: '2nd' },
  { place: 3, cls: 'bronze', label: '3rd' },
]

export default function Podium({ rows }) {
  const top = rows.slice(0, 3)
  if (top.length === 0) return null
  return (
    <section className="pd" aria-label="Top three learners">
      {ORDER.map((idx) => {
        const r = top[idx]
        if (!r) return <div key={`empty-${idx}`} className="pd-slot empty" aria-hidden="true" />
        const m = META[idx]
        const initial = (r.full_name || '?').trim().charAt(0).toUpperCase()
        return (
          <div key={`user-${r.user_id}`} className={`pd-slot ${m.cls} ${r.is_me ? 'me' : ''}`} style={{ '--d': `${(2 - idx) * 0.18}s` }}>
            <div className="pd-person">
              <span className="pd-crown"><Icon name="trophy" size={idx === 0 ? 28 : 22} /></span>
              <span className="pd-avatar">{initial}</span>
              <strong className="pd-name">{r.full_name}{r.is_me && <em> (you)</em>}</strong>
              <span className="pd-points"><CountUp value={r.total_points || 0} /> pts</span>
            </div>
            <div className="pd-block"><b>{m.label}</b></div>
          </div>
        )
      })}
    </section>
  )
}
