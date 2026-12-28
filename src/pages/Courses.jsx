import { useState } from 'react'
import { Link } from 'react-router-dom'
import { courses } from '../api/api'
import { useAsync, useDocumentTitle } from '../hooks'
import { Async, Empty, PageHeader, ProgressBar } from '../components/ui'
import Icon from '../components/Icon'
import './courses.css'

const COLORS = ['#2563eb', '#0f766e', '#7c3aed', '#be123c', '#b45309']

function Book({ c, i }) {
  const done = c.progress_percent === 100
  const action = done ? 'Read again' : c.progress_percent > 0 ? 'Continue reading' : 'Start reading'
  return (
    <Link to={`/courses/${c.slug}`} className="bk" style={{ '--c': COLORS[i % COLORS.length], '--d': `${i * 90}ms` }}>
      <div className="bk-3d">
        <div className="bk-page">
          <h3>{c.title}</h3>
          <p>{c.description}</p>
          <b>{action} <Icon name="arrowRight" size={16} /></b>
        </div>
        <div className="bk-cover" aria-hidden="true">
          <span><Icon name="book" size={30} /></span>
          <strong>{c.title}</strong>
          <small>{done ? 'Completed' : `${c.total_pages} pages`}</small>
          {c.progress_percent > 0 && <i className="bk-mark" />}
        </div>
      </div>
      <i className="bk-plank" aria-hidden="true" />
      <ProgressBar value={c.progress_percent} tone={done ? 'green' : ''} />
      <small className="muted">{c.progress_percent}% read</small>
    </Link>
  )
}

// The book to pick up next, with totals for the whole library.
function Desk({ data }) {
  const next = data.find((c) => c.progress_percent > 0 && c.progress_percent < 100)
    || data.find((c) => c.progress_percent === 0) || data[0]
  const pages = data.reduce((n, c) => n + c.total_pages, 0)
  const done = data.filter((c) => c.progress_percent === 100).length
  return (
    <section className="bk-desk">
      <div>
        <small>{next.progress_percent > 0 && next.progress_percent < 100 ? 'Continue where you left off' : 'Your next read'}</small>
        <h2>{next.title}</h2>
        <p>{next.description}</p>
        <Link className="btn" to={`/courses/${next.slug}`}>Open book</Link>
      </div>
      <ul>
        <li className="tilt-3d"><b>{data.length}</b>books</li>
        <li className="tilt-3d"><b>{pages}</b>pages</li>
        <li className="tilt-3d"><b>{done}</b>finished</li>
      </ul>
    </section>
  )
}

export default function Courses() {
  useDocumentTitle('Courses')
  const state = useAsync(() => courses.list(), [])
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()

  return (
    <>
      <PageHeader title="Your library" subtitle="Hover over a book to open it, then click to read." />
      <input
        className="bk-search" type="search" placeholder="Search courses…" aria-label="Search courses"
        value={q} onChange={(e) => setQ(e.target.value)}
      />
      <div className="async-slot courses-slot">
        <Async state={state}>
          {(data) => {
            const list = data.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(term))
            return list.length === 0
              ? <Empty title="No courses found" text="Try a different search." />
              : (
                <>
                  <Desk data={data} />
                  <div className="bk-shelf">{list.map((c, i) => <Book key={c.id} c={c} i={i} />)}</div>
                </>
              )
          }}
        </Async>
      </div>
    </>
  )
}