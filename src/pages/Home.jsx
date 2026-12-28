import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { progress } from '../api/api'
import { useAuth } from '../context/AuthContext'
import { useAsync, useDocumentTitle } from '../hooks'
import { Async, ProgressBar } from '../components/ui'
import { CountUp } from '../components/fx'
import Icon from '../components/Icon'
import './home.css'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Late night session' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const BOARD = [
  { to: '/puzzle', title: 'Daily Puzzle', text: 'One word a day. Win to earn points.', icon: 'puzzle' },
  { to: '/study-lab', title: 'AI Study Lab', text: 'Tutor, flashcards, concept maps and more.', icon: 'flask' },
  { to: '/projects', title: 'Project Lab', text: 'Practise by building projects.', icon: 'code' },
]

// Each course is a runway. The plane waits as far along it as you have read.
function Airfield({ courses }) {
  const navigate = useNavigate()
  const first = courses.findIndex((c) => !c.is_completed)
  const [sel, setSel] = useState(Math.max(0, first))
  const [flying, setFlying] = useState(false)
  const c = courses[sel]

  if (!c) return <p className="hm-panel">No courses yet. <Link to="/courses">Browse courses</Link></p>

  const takeOff = (i) => {
    setSel(i)
    const go = () => navigate(`/courses/${courses[i].slug}`)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
    setFlying(true)
    setTimeout(go, 1500)
  }

  return (
    <section className="hm-field">
      <div
        className="hm-view"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--p', ((e.clientX - r.left) / r.width - 0.5).toFixed(3))
        }}
        onPointerLeave={(e) => e.currentTarget.style.setProperty('--p', 0)}
      >
        <i className="hm-stars" />
        <i className="hm-sun" />
        <i className="hm-cloud c1" />
        <i className="hm-cloud c2" />
        <div className="hm-ground">
          {courses.map((r, i) => (
            <button
              key={r.course_id} className={`hm-runway ${i === sel ? 'on' : ''}`}
              aria-label={`Select ${r.title}`} aria-pressed={i === sel}
              disabled={flying} onClick={() => setSel(i)}
            >
              <span style={{ height: `${r.progress_percent}%` }} />
              <b>{i + 1}</b>
            </button>
          ))}
          <div
            className={`hm-craft ${flying ? 'fly' : ''}`} aria-hidden="true"
            style={{ left: `${((sel + 0.5) / courses.length) * 100}%`, bottom: `${8 + c.progress_percent * 0.55}%` }}
          >
            <svg viewBox="0 0 100 100">
              <path d="M50 2C56 8 56 20 56 34L98 60V70L56 58V78L70 90V96L50 90L30 96V90L44 78V58L2 70V60L44 34C44 20 44 8 50 2Z" />
            </svg>
          </div>
        </div>
      </div>
      <div className="hm-courses">
        {courses.map((r, i) => (
          <article
            key={r.course_id} className={`hm-course ${i === sel ? 'on' : ''}`}
            style={{ '--c': ['#f5c542', '#38bdf8', '#34d399', '#a78bfa', '#fb7185'][i % 5] }}
            onPointerEnter={() => !flying && setSel(i)} onFocus={() => !flying && setSel(i)}
          >
            <b>Runway {i + 1}</b>
            <h3>{r.title}</h3>
            <p>{r.is_completed ? 'Completed' : `${r.completed_pages} of ${r.total_pages} pages read`}</p>
            <ProgressBar value={r.progress_percent} tone={r.is_completed ? 'green' : ''} />
            <button className="btn btn-small" onClick={() => takeOff(i)} disabled={flying}>
              {flying && i === sel ? 'Taking off' : r.is_completed ? 'Fly again' : r.completed_pages ? 'Resume flight' : 'Take off'}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

// 30 days of points as columns. Tap or focus a column to read it.
function Skyline({ days }) {
  const byDay = Object.fromEntries(days.map((d) => [d.day, d.points]))
  const list = Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (29 - i))
    const key = d.toISOString().slice(0, 10)
    return { key, points: byDay[key] || 0 }
  })
  const max = Math.max(1, ...list.map((d) => d.points))
  const [pick, setPick] = useState(29)
  return (
    <>
      <div className="hm-totals">
        <p><strong>{list.reduce((sum, d) => sum + d.points, 0)}</strong> points this month</p>
        <p><strong>{list.filter((d) => d.points > 0).length}</strong> active days</p>
      </div>
      <p className="muted small" aria-live="polite">{list[pick].key}: {list[pick].points} points</p>
      <div className="hm-sky">
        {list.map((d, i) => (
          <button
            key={d.key} aria-label={`${d.key}: ${d.points} points`}
            className={`${d.points ? 'lit' : ''} ${i === pick ? 'on' : ''}`}
            style={{ height: `${8 + (d.points / max) * 92}%` }}
            onClick={() => setPick(i)} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)}
          />
        ))}
      </div>
      {!list[29].points && <p className="hm-nudge">No points yet today. <Link to="/puzzle">Play the daily puzzle</Link></p>}
    </>
  )
}

export default function Home() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const summary = useAsync(() => progress.summary(), [])
  const activity = useAsync(() => progress.activity(30), [])

  const s = summary.data
  const stats = [
    ['flame', 'Day streak', s?.current_streak ?? user.current_streak],
    ['star', 'Points', s?.total_points ?? user.total_points],
    ['book', 'Pages read', s?.pages_read],
    ['trophy', s ? `Level ${s.difficulty_level}` : 'Level', s?.level_name ?? user.level_name],
  ]

  return (
    <div className="hm">
      <header className="hm-head">
        <div>
          <h1>{greeting()}, <span>{(user.full_name || 'there').split(' ')[0]}</span></h1>
          <p>{user.active_today ? 'Your streak is safe. Pick a runway.' : 'Pick a runway and keep your streak going.'}</p>
        </div>
        <i className="hm-route" aria-hidden="true"><Icon name="arrowRight" size={16} /></i>
        <dl className="hm-stats">
          {stats.map(([icon, label, value]) => (
            <div key={icon} className={`tilt-3d hm-${icon}`}>
              <dt><i><Icon name={icon} size={22} /></i>{label}</dt>
              <dd>{typeof value === 'number' ? <CountUp value={value} /> : value ?? '–'}</dd>
            </div>
          ))}
        </dl>
      </header>

      <Async state={summary}>{(d) => <Airfield courses={d.courses} />}</Async>

      <div className="hm-split">
        <section className="hm-panel hm-departures">
          <h2>Departures</h2>
          {BOARD.map((b) => (
            <Link key={b.to} to={b.to} className="hm-flight">
              <i><Icon name={b.icon} size={22} /></i>
              <strong>{b.title}</strong>
              <span className="hm-info">{b.text}</span>
              <em aria-hidden="true">Open <Icon name="arrowRight" size={15} /></em>
            </Link>
          ))}
        </section>
        <section className="hm-panel">
          <h2>Last 30 days</h2>
          <Async state={activity}>{(d) => <Skyline days={d} />}</Async>
        </section>
      </div>
    </div>
  )
}