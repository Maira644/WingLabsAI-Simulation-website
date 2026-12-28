import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { courses } from '../api/api'
import { useAsync, useDocumentTitle } from '../hooks'
import { Async, ErrorBox } from '../components/ui'
import Icon from '../components/Icon'
import './study.css'

export default function CourseDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const state = useAsync(() => courses.detail(slug), [slug])
  useDocumentTitle(state.data?.title || 'Course')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const start = async (course) => {
    const pages = course.modules.flatMap((m) => m.pages)
    const target = pages.find((p) => !p.is_read) || pages[0]
    if (!target) return
    setBusy(true)
    try {
      if (!course.is_enrolled) await courses.enroll(slug)
      navigate(`/courses/${slug}/lesson/${target.id}`)
    } catch (e) { setError(e); setBusy(false) }
  }

  return (
    <Async state={state}>{(c) => {
      const next = c.modules.flatMap((m) => m.pages).find((p) => !p.is_read)
      return (
        <div className="cd">
          <header className="cd-hero cd-hero-3d">
            <div className="cd-airflow" aria-hidden="true">
              <i /><i /><i />
            </div>
            <div className="cd-hero-copy">
              <h1 className="cd-hero-title">{c.title}</h1>
              <p className="cd-hero-description">{c.description}</p>
              <button className="btn cd-start-3d" disabled={busy || c.total_pages === 0} onClick={() => start(c)}>
                {c.completed_pages === 0 ? 'Start course' : c.is_completed ? 'Review course' : 'Continue'} <Icon name="arrowRight" size={18} />
              </button>
            </div>
            <div className="cd-ring cd-ring-3d" style={{ '--v': `${c.progress_percent}%` }}>
              <div><strong>{c.progress_percent}%</strong><small>{c.completed_pages} of {c.total_pages} pages</small></div>
            </div>
          </header>
          {error && <ErrorBox error={error} />}
          <nav className="cd-tools">
            {[[`/courses/${slug}/quiz`, 'puzzle', 'Take a quiz', 'Test what you read'],
              [`/study-lab?course=${slug}`, 'flask', 'AI Study Lab', 'Study with a tutor'],
              [`/projects?course=${slug}`, 'code', 'Project lab', 'Practise by building'],
              ...(c.is_completed ? [[`/certificates?course=${slug}`, 'award', 'Get certificate', 'Course complete']] : []),
            ].map(([to, icon, title, text], i) => (
              <Link key={to} to={to} className="tilt-3d cd-tool-motion" style={{ '--cd-delay': `${i * 60}ms` }}><Icon name={icon} size={24} /><span><b>{title}</b><small>{text}</small></span></Link>
            ))}
          </nav>
          <div className="cd-chapters">
            {c.modules.map((m, i) => (
              <section key={m.id} className="cd-chapter-3d" style={{ '--d': `${i * 80}ms` }}>
                <header>
                  <b>Chapter {m.order}</b>
                  <h3>{m.title}</h3>
                  <small>{m.pages.filter((p) => p.is_read).length} of {m.pages.length} read</small>
                </header>
                {m.pages.map((p) => (
                  <Link key={p.id} to={`/courses/${slug}/lesson/${p.id}`} className={`cd-lesson-3d ${p.is_read ? 'read' : p.id === next?.id ? 'next' : ''}`}>
                    <i><Icon name={p.is_read ? 'check' : 'book'} size={15} /></i>
                    <span>{p.title}</span>
                    {p.id === next?.id && <em>Next up</em>}
                  </Link>
                ))}
              </section>
            ))}
          </div>
        </div>
      )
    }}</Async>
  )
}