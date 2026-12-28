import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { courses as coursesApi, detective } from '../api/api'
import { useAuth } from '../context/AuthContext'
import { useAsync, useDocumentTitle } from '../hooks'
import { ErrorBox, LanguageToggle, Spinner } from '../components/ui'
import Icon from '../components/Icon'
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from '../config'
import '../detective.css'

const MIN_NOTES = 80
const MAX_NOTES = 6000
const LETTERS = ['A', 'B', 'C', 'D']
const NOTE_TILTS = [-2.2, 1.6, -1.1, 2.4, -1.8, 1.2]
const TAPE_TEXT = 'CRIME SCENE  ·  DO NOT CROSS  ·  WINGLABS CASE FILE  ·  '.repeat(4)
const LOADING_LINES = [
  'Sealing the crime scene…',
  'Dusting for fingerprints…',
  'Interviewing the witnesses…',
  'Cross-checking the evidence…',
  'Writing up the case file…',
]
const CONFETTI_COLORS = ['#f5c542', '#e5484d', '#60a5fa', '#5fe0aa', '#f8fafc']

const pad = (n) => String(n).padStart(2, '0')
const getLang = () => {
  try { return localStorage.getItem(LANGUAGE_STORAGE_KEY) || DEFAULT_LANGUAGE } catch { return DEFAULT_LANGUAGE }
}
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const canHover = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover)').matches

/* ------------------------------------------------------------------ 3D helpers */

// A card that tilts toward the mouse (pure CSS 3D, no library). Turned off for touch screens and reduced motion.
function Tilt({ as: Tag = 'div', max = 9, className = '', onMouseMove, onMouseLeave, children, ...rest }) {
  const ref = useRef(null)
  const live = useMemo(() => !reducedMotion() && canHover(), [])

  const move = (e) => {
    onMouseMove?.(e)
    const el = ref.current
    if (!live || !el) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', `${((px - 0.5) * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--rx', `${(-(py - 0.5) * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
  }
  const leave = (e) => {
    onMouseLeave?.(e)
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <Tag ref={ref} className={`dt-tilt ${className}`} onMouseMove={move} onMouseLeave={leave} {...rest}>
      {children}
      <span className="dt-glare" aria-hidden="true" />
    </Tag>
  )
}

// The dark crime-scene room: a 3D floor with a chalk outline of an aircraft, evidence markers,
// police tape and a flashlight that follows the mouse.
function Hero({ children }) {
  const ref = useRef(null)
  const live = useMemo(() => !reducedMotion() && canHover(), [])

  const move = (e) => {
    const el = ref.current
    if (!live || !el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    el.style.setProperty('--px', ((x - 0.5) * 2).toFixed(3))
    el.style.setProperty('--py', ((y - 0.5) * 2).toFixed(3))
  }

  return (
    <div ref={ref} className="dt-hero" onMouseMove={move}>
      <div className="dt-hero-room" aria-hidden="true">
        <div className="dt-floor-wrap">
          <div className="dt-floor">
            <svg className="dt-chalk" viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              <defs>
                <filter id="dtChalk" x="-10%" y="-10%" width="120%" height="120%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
                </filter>
              </defs>
              <g filter="url(#dtChalk)">
                <path d="M150 20C160 20 164 50 164 90L164 230C164 250 158 270 150 282C142 270 136 250 136 230L136 90C136 50 140 20 150 20Z" />
                <path d="M136 120L20 190L20 210L136 180Z" />
                <path d="M164 120L280 190L280 210L164 180Z" />
                <path d="M138 245L96 268L96 278L140 266Z" />
                <path d="M162 245L204 268L204 278L160 266Z" />
              </g>
            </svg>
            <span className="dt-marker m1">1</span>
            <span className="dt-marker m2">2</span>
            <span className="dt-marker m3">3</span>
            <span className="dt-marker m4">4</span>
          </div>
        </div>
        <div className="dt-tape dt-tape-a"><div className="dt-tape-track"><span>{TAPE_TEXT}</span><span>{TAPE_TEXT}</span></div></div>
        <div className="dt-tape dt-tape-b"><div className="dt-tape-track"><span>{TAPE_TEXT}</span><span>{TAPE_TEXT}</span></div></div>
        <div className="dt-beam" />
      </div>
      <div className="dt-hero-copy">{children}</div>
    </div>
  )
}

const Silhouette = ({ cleared }) => (
  <svg viewBox="0 0 120 140" className={`dt-sil ${cleared ? 'cleared' : ''}`} aria-hidden="true">
    <circle cx="60" cy="48" r="26" />
    <path d="M12 140c2-34 22-52 48-52s46 18 48 52z" />
    <text x="60" y="58" textAnchor="middle" className="dt-sil-q">{cleared ? '✓' : '?'}</text>
  </svg>
)

// Types the story out like a typewriter. Click to skip.
function Typed({ text }) {
  const [n, setN] = useState(() => (reducedMotion() ? text.length : 0))
  useEffect(() => {
    if (n >= text.length) return undefined
    const t = setTimeout(() => setN((v) => Math.min(text.length, v + 3)), 16)
    return () => clearTimeout(t)
  }, [n, text])
  const done = n >= text.length
  return (
    <p
      className={`dt-typed ${done ? '' : 'dt-caret'}`}
      onClick={() => setN(text.length)}
      title={done ? undefined : 'Click to skip'}
    >
      {text.slice(0, n)}
    </p>
  )
}

/* ------------------------------------------------------------------ lobby */

function Investigating() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % LOADING_LINES.length), 2200)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="dt-investigating card" role="status" aria-live="polite">
      <div className="dt-lens" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>
      <h3>Building your case…</h3>
      <p className="muted" key={i}>{LOADING_LINES[i]}</p>
      <p className="muted small">The AI is writing a mystery from your material. This takes a few seconds.</p>
    </div>
  )
}

const SOURCE_TABS = [
  ['course', 'Whole course', 'book'],
  ['page', 'One lesson', 'list'],
  ['notes', 'My notes', 'code'],
]

function Lobby() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(() => (params.get('page') ? 'page' : 'course'))
  const [courseSlug, setCourseSlug] = useState(() => params.get('course') || '')
  const [pageId, setPageId] = useState(() => params.get('page') || '')
  const [notes, setNotes] = useState('')
  const [language, setLanguage] = useState(getLang)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const courseList = useAsync(() => coursesApi.list(), [])
  const files = useAsync(() => detective.list(), [])
  const detail = useAsync(
    () => (mode === 'page' && courseSlug ? coursesApi.detail(courseSlug) : Promise.resolve(null)),
    [mode, courseSlug],
  )

  useEffect(() => {
    if (!courseSlug && courseList.data?.length) {
      const first = courseList.data.find((c) => c.total_pages !== 0) || courseList.data[0]
      setCourseSlug(first.slug)
    }
  }, [courseList.data, courseSlug])

  const pages = useMemo(
    () => (detail.data?.modules || []).flatMap((m) => (m.pages || []).map((p) => ({ id: p.id, label: `${m.title} — ${p.title}` }))),
    [detail.data],
  )
  useEffect(() => {
    if (mode !== 'page' || !pages.length) return
    if (!pages.some((p) => String(p.id) === String(pageId))) setPageId(String(pages[0].id))
  }, [mode, pages, pageId])

  const notesLen = notes.trim().length
  const canSubmit = !busy && (
    mode === 'notes' ? notesLen >= MIN_NOTES
      : mode === 'page' ? !!courseSlug && !!pageId
        : !!courseSlug
  )

  const changeLanguage = (l) => {
    setLanguage(l)
    try { localStorage.setItem(LANGUAGE_STORAGE_KEY, l) } catch { /* ignore */ }
  }

  const open = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    const body = { language }
    if (mode === 'notes') body.notes = notes.trim()
    else {
      body.course_slug = courseSlug
      if (mode === 'page') body.page_id = Number(pageId)
    }
    setBusy(true)
    setError(null)
    try {
      const created = await detective.create(body)
      navigate(`/detective/${created.case_id}`, { state: { fresh: created } })
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <div className="dt">
      <Hero>
        <span className="dt-eyebrow">New · AI mystery mode</span>
        <h1 className="dt-title">Detective Mode</h1>
        <p className="dt-lead">
          Your syllabus is the crime scene. Study the evidence, question the suspects and crack the case.
        </p>
        <div className="dt-chips">
          <span><b>1</b> Read the evidence</span>
          <span><b>2</b> Question suspects</span>
          <span><b>3</b> Unlock clues</span>
        </div>
      </Hero>

      {busy ? <Investigating /> : (
        <form className="dt-open card" onSubmit={open}>
          <div className="row row-between" style={{ marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Open a new case</h2>
            <LanguageToggle value={language} onChange={changeLanguage} />
          </div>

          <div className="dt-tabs" role="tablist" aria-label="Case source">
            {SOURCE_TABS.map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                className={mode === value ? 'on' : ''}
                onClick={() => setMode(value)}
              >
                <Icon name={icon} size={18} /> {label}
              </button>
            ))}
          </div>

          {mode !== 'notes' && (
            <div className="dt-fields">
              <div className="field">
                <label htmlFor="dt-course">Course</label>
                {courseList.loading && !courseList.data ? <Spinner label="Loading courses…" /> : (
                  <select id="dt-course" value={courseSlug} onChange={(e) => { setCourseSlug(e.target.value); setPageId('') }}>
                    {(courseList.data || []).map((c) => (
                      <option key={c.slug} value={c.slug} disabled={c.total_pages === 0}>
                        {c.title}{c.total_pages === 0 ? ' (no lessons yet)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {mode === 'page' && (
                <div className="field">
                  <label htmlFor="dt-page">Lesson</label>
                  {detail.loading && !pages.length ? <Spinner label="Loading lessons…" /> : (
                    <select id="dt-page" value={pageId} onChange={(e) => setPageId(e.target.value)}>
                      {pages.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === 'notes' && (
            <div className="field" style={{ marginTop: '1rem' }}>
              <label htmlFor="dt-notes">Paste your study notes</label>
              <textarea
                id="dt-notes"
                value={notes}
                maxLength={MAX_NOTES}
                placeholder="Paste a chapter, your class notes or a summary here (at least 80 characters)…"
                onChange={(e) => setNotes(e.target.value)}
                style={{ minHeight: 150 }}
              />
              <div className="row row-between small muted" style={{ marginTop: '.35rem' }}>
                <span>Notes cases are practice runs, so they do not earn points.</span>
                <span style={{ color: notesLen > 0 && notesLen < MIN_NOTES ? '#ff8a8d' : undefined }}>
                  {notesLen}/{MAX_NOTES}{notesLen > 0 && notesLen < MIN_NOTES ? ` (need ${MIN_NOTES - notesLen} more)` : ''}
                </span>
              </div>
            </div>
          )}

          {error && <ErrorBox error={error} />}

          <button className="dt-cta" type="submit" disabled={!canSubmit}>
            <Icon name="search" size={20} /> Open the case file
          </button>
        </form>
      )}

      <h2 className="dt-h"><span>★</span> My case files</h2>
      {files.loading && !files.data && <Spinner label="Loading your case files…" />}
      {files.error && <ErrorBox error={files.error} onRetry={files.reload} />}
      {files.data && files.data.length === 0 && (
        <div className="card muted">No cases yet. Open your first one above and start investigating.</div>
      )}
      {files.data && files.data.length > 0 && (
        <div className="dt-folders">
          {files.data.map((f) => (
            <Tilt as={Link} key={f.case_id} to={`/detective/${f.case_id}`} className={`dt-folder ${f.status}`} max={8}>
              <span className="dt-folder-tab">CASE #{pad(f.case_id)}</span>
              <div className={`dt-stamp dt-stamp-sm ${f.status === 'closed' ? 'closed' : 'open'}`}>{f.status === 'closed' ? 'CLOSED' : 'OPEN'}</div>
              <h3>{f.title}</h3>
              <div className="muted small">{f.course_title || 'My notes'}</div>
              <div className="dt-meter small" aria-label={`${f.solved_count} of ${f.total_suspects} suspects cleared`}>
                {Array.from({ length: f.total_suspects }, (_, i) => <i key={i} className={i < f.solved_count ? 'on' : ''} />)}
              </div>
              <div className="row row-between small muted">
                <span>{f.solved_count}/{f.total_suspects} cleared</span>
                <span>{new Date(f.created_at).toLocaleDateString()}</span>
              </div>
            </Tilt>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ case view */

function SuspectCard({ s, index, onOpen }) {
  const cleared = s.status === 'cleared'
  return (
    <Tilt
      as="button"
      type="button"
      className={`dt-suspect ${cleared ? 'cleared' : ''}`}
      max={11}
      onClick={() => onOpen(s.id)}
      aria-label={`Question suspect ${s.codename}`}
    >
      <div className="dt-mug">
        <Silhouette cleared={cleared} />
        <span className="dt-mug-no">#{pad(index + 1)}</span>
      </div>
      <div className="dt-suspect-body">
        <div className="dt-codename">{s.codename}</div>
        <div className="dt-concept">File: {s.name}</div>
        <p className="dt-profile">{s.profile}</p>
        <div className="dt-suspect-foot">
          {cleared
            ? <span className="dt-tag ok">Clue unlocked</span>
            : <span className="dt-tag">Question suspect →</span>}
          {!cleared && s.eliminated_options.length > 0 && (
            <span className="dt-tag bad">{s.eliminated_options.length} wrong</span>
          )}
        </div>
      </div>
      {cleared && <div className="dt-stamp dt-stamp-cleared">CLEARED</div>}
    </Tilt>
  )
}

function Interrogation({ data, suspect, fb, busy, error, onPick, onClose, onRecheck, onNext, hasNext }) {
  const closed = data.status === 'closed'
  const cleared = suspect.status === 'cleared'
  const canAnswer = !cleared && !closed && !busy
  const index = data.suspects.findIndex((s) => s.id === suspect.id)
  const mine = fb && fb.suspect_id === suspect.id ? fb : null
  const wrong = mine && !mine.correct

  return createPortal(
    <div className="dt-backdrop" onClick={onClose}>
      <div
        className="dt-room"
        role="dialog"
        aria-modal="true"
        aria-label={`Interrogation of ${suspect.codename}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="dt-room-x" onClick={onClose} aria-label="Close">×</button>
        <div className="dt-room-left">
          <div className="dt-cone" aria-hidden="true" />
          <Silhouette cleared={cleared} />
          <div className="dt-plate">
            <span>Suspect #{pad(index + 1)}</span>
            <strong>{suspect.codename}</strong>
            <em>{suspect.name}</em>
          </div>
        </div>

        <div className="dt-room-right">
          <div className="dt-room-tag">Interrogation room</div>
          <p className="dt-profile-line">{suspect.profile}</p>
          <h3 className="dt-q">{suspect.question}</h3>

          <div key={wrong ? `shake-${data.mistakes}` : 'calm'} className={`dt-opts ${wrong ? 'dt-shake' : ''}`}>
            {suspect.options.map((o, i) => {
              const out = suspect.eliminated_options.includes(i)
              const right = !!mine?.correct && mine.selected === i
              return (
                <button
                  key={i}
                  type="button"
                  className={`dt-opt ${out ? 'out' : ''} ${right ? 'right' : ''}`}
                  disabled={!canAnswer || out}
                  onClick={() => onPick(suspect, i)}
                >
                  <span className="dt-opt-k">{LETTERS[i]}</span>
                  <span>{o}</span>
                </button>
              )
            })}
          </div>

          {busy && <p className="muted small" style={{ marginTop: '.8rem' }}>Checking the alibi…</p>}
          {error && <ErrorBox error={error} />}

          {wrong && (
            <div className="dt-hint" role="status">
              <strong>Detective&apos;s note</strong>
              <p>{mine.hint}</p>
              <button type="button" className="btn btn-small" onClick={() => onRecheck(mine.evidence_ref)}>
                Re-check evidence E{mine.evidence_ref}: {mine.evidence_title}
              </button>
              <span className="muted small"> or try another option.</span>
            </div>
          )}

          {cleared && (
            <div className="dt-clue" role="status">
              <div className="dt-clue-tag">
                Clue unlocked{mine?.points_awarded > 0 ? ` · +${mine.points_awarded} pts` : ''}
              </div>
              <p>{suspect.clue}</p>
              <p className="dt-why"><b>Why:</b> {suspect.explanation}</p>
              <div className="row" style={{ marginTop: '.8rem' }}>
                {hasNext && <button type="button" className="btn btn-small" onClick={onNext}>Question next suspect →</button>}
                {!hasNext && <button type="button" className="btn btn-small" onClick={onClose}>{closed ? 'Read the verdict' : 'Back to the line-up'}</button>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

function Celebration({ points, perfect, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200)
    return () => clearTimeout(t)
  }, [onDone])
  const bits = useMemo(() => Array.from({ length: 30 }, (_, i) => ({
    x: `${(i * 37) % 100}%`,
    d: `${2.4 + ((i * 7) % 10) / 6}s`,
    delay: `${((i * 13) % 12) / 10}s`,
    r: `${(i * 53) % 360}deg`,
    c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  })), [])
  return createPortal(
    <div className="dt-celebrate" onClick={onDone} role="status">
      {bits.map((b, i) => (
        <i key={i} className="dt-bit" style={{ '--x': b.x, '--d': b.d, '--delay': b.delay, '--r': b.r, '--c': b.c }} />
      ))}
      <div className="dt-bigstamp">CASE CLOSED</div>
      <p className="dt-celebrate-sub">
        {perfect ? 'Perfect run! No wrong answers.' : 'Well done, detective.'}
        {points > 0 ? `  +${points} points earned.` : ''}
      </p>
    </div>,
    document.body,
  )
}

function Verdict({ data }) {
  const sol = data.solution
  const perfect = data.mistakes === 0
  return (
    <section className="dt-verdict">
      <div className="dt-stamp dt-stamp-big closed">CASE CLOSED</div>
      <h2>The verdict</h2>
      <p className="dt-verdict-text">{sol.verdict}</p>
      <h3>Hidden connections</h3>
      <ul className="dt-links">
        {sol.connections.map((c, i) => <li key={i} style={{ '--i': i }}>{c}</li>)}
      </ul>
      <div className="row" style={{ marginTop: '1rem' }}>
        <span className="pill green">{data.solved_count}/{data.total_suspects} suspects cleared</span>
        <span className={`pill ${perfect ? 'amber' : ''}`}>{perfect ? 'Perfect run' : `${data.mistakes} wrong answer${data.mistakes === 1 ? '' : 's'}`}</span>
        <span className="pill blue">{data.points_enabled ? `+${data.points_awarded} points` : 'Practice case · no points'}</span>
      </div>
      <div className="row" style={{ marginTop: '1.2rem' }}>
        <Link to="/detective" className="btn">Open a new case</Link>
        <Link to="/courses" className="btn btn-ghost">Back to courses</Link>
      </div>
    </section>
  )
}

function CaseView({ caseId }) {
  const location = useLocation()
  const { refresh } = useAuth()
  const fresh = location.state?.fresh
  const [data, setData] = useState(() => (fresh && String(fresh.case_id) === String(caseId) ? fresh : null))
  const [loadError, setLoadError] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const [fb, setFb] = useState(null)
  const [busy, setBusy] = useState(false)
  const [answerError, setAnswerError] = useState(null)
  const [highlight, setHighlight] = useState(null)
  const [celebrate, setCelebrate] = useState(null)
  const [toast, setToast] = useState(null)

  const load = () => {
    setLoadError(null)
    return detective.get(caseId).then(setData).catch(setLoadError)
  }
  useEffect(() => {
    if (!data) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId])

  useDocumentTitle(data?.title ? `${data.title} · Detective` : 'Detective Mode')

  // lock page scroll behind the pop-ups, Esc closes the interrogation room
  useEffect(() => {
    if (activeId == null && !celebrate) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape' && !celebrate) setActiveId(null) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [activeId, celebrate])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (highlight == null) return undefined
    const t = setTimeout(() => setHighlight(null), 5200)
    return () => clearTimeout(t)
  }, [highlight])

  if (loadError) {
    return (
      <div className="dt">
        <ErrorBox error={loadError} onRetry={load} />
        <Link to="/detective" className="btn btn-ghost">← Back to case files</Link>
      </div>
    )
  }
  if (!data) return <div className="dt"><Spinner label="Opening the case file…" /></div>

  const closed = data.status === 'closed'
  const active = data.suspects.find((s) => s.id === activeId) || null
  const activeIndex = active ? data.suspects.findIndex((s) => s.id === active.id) : -1
  const nextOpen = active
    ? [...data.suspects.slice(activeIndex + 1), ...data.suspects.slice(0, activeIndex)].find((s) => s.status === 'open')
    : null
  const clues = data.suspects.filter((s) => s.status === 'cleared')
  const sourceLabel = data.source === 'notes' ? 'Your notes' : data.source === 'page' ? 'One lesson' : 'Whole course'

  const openSuspect = (id) => { setFb(null); setAnswerError(null); setActiveId(id) }

  const pick = async (suspect, index) => {
    setBusy(true)
    setAnswerError(null)
    try {
      const res = await detective.answer(data.case_id, suspect.id, index)
      setData(res.case)
      setFb({ ...res, selected: index })
      if (res.points_awarded > 0) {
        setToast(`+${res.points_awarded} points`)
        refresh().catch(() => {})
      }
      if (res.case_closed) {
        setTimeout(() => {
          setActiveId(null)
          setCelebrate({ points: res.case.points_awarded, perfect: res.case.mistakes === 0 })
        }, 1600)
      }
    } catch (e) {
      setAnswerError(e)
      if (e.status === 409) load() // the case changed (for example in another tab)
    } finally {
      setBusy(false)
    }
  }

  const recheck = (n) => {
    setActiveId(null)
    setHighlight(n)
    setTimeout(() => document.getElementById(`dt-ev-${n}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }), 120)
  }

  const finishCelebration = () => {
    setCelebrate(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="dt">
      <div className="dt-case-head">
        <Link to="/detective" className="dt-back">← Case files</Link>
        <div className="row row-between" style={{ alignItems: 'flex-end' }}>
          <div>
            <span className="dt-case-tag">CASE #{pad(data.case_id)}</span>
            <h1 className="dt-case-title">{data.title}</h1>
            <div className="row small" style={{ marginTop: '.4rem' }}>
              <span className="pill">{sourceLabel}{data.course_title ? ` · ${data.course_title}` : ''}</span>
              {!data.points_enabled && <span className="pill amber" title="Notes cases and repeat courses are practice runs">Practice case · no points</span>}
              <span className="pill green">+{data.points_awarded} pts</span>
              {data.mistakes > 0 && <span className="pill red">{data.mistakes} wrong</span>}
            </div>
          </div>
          <div className="dt-meter-wrap">
            <div className="small muted">{data.solved_count}/{data.total_suspects} suspects cleared</div>
            <div className="dt-meter" aria-hidden="true">
              {data.suspects.map((s) => <i key={s.id} className={s.status === 'cleared' ? 'on' : ''} />)}
            </div>
          </div>
        </div>
      </div>

      {closed && data.solution && <Verdict data={data} />}

      <div className="dt-top">
        <section className="dt-dossier">
          <span className="dt-confidential">CONFIDENTIAL</span>
          <h2>Case briefing</h2>
          <Typed key={data.case_id} text={data.scene} />
        </section>
        <aside className="dt-notebook">
          <h2>Detective&apos;s notebook</h2>
          {clues.length === 0 && <p className="muted small">Clear a suspect to unlock the first clue.</p>}
          <ol>
            {clues.map((s) => (
              <li key={s.id}><span>Clue from {s.codename}</span>{s.clue}</li>
            ))}
          </ol>
        </aside>
      </div>

      <h2 className="dt-h"><span>01</span> Evidence board</h2>
      <section className="dt-board" aria-label="Evidence board">
        <svg className="dt-string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 62 C 14 18, 30 96, 48 44 S 82 74, 100 26" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="dt-notes">
          {data.evidence.map((e, i) => (
            <Tilt
              key={e.id}
              id={`dt-ev-${e.id}`}
              max={7}
              className={`dt-note ${highlight === e.id ? 'hl' : ''}`}
              style={{ '--rot': `${NOTE_TILTS[i % NOTE_TILTS.length]}deg` }}
            >
              <span className="dt-pin" aria-hidden="true" />
              {highlight === e.id && <span className="dt-recheck">Re-check this!</span>}
              <div className="dt-note-no">E{e.id}</div>
              <h4>{e.title}</h4>
              <p>{e.fact}</p>
            </Tilt>
          ))}
        </div>
      </section>

      <h2 className="dt-h"><span>02</span> Suspect line-up</h2>
      <p className="muted small" style={{ marginTop: '-.3rem' }}>
        Each suspect is a main topic. Click a file to start the interrogation.
      </p>
      <div className="dt-lineup">
        {data.suspects.map((s, i) => <SuspectCard key={s.id} s={s} index={i} onOpen={openSuspect} />)}
      </div>

      {active && (
        <Interrogation
          data={data}
          suspect={active}
          fb={fb}
          busy={busy}
          error={answerError}
          onPick={pick}
          onClose={() => setActiveId(null)}
          onRecheck={recheck}
          onNext={() => nextOpen && openSuspect(nextOpen.id)}
          hasNext={!!nextOpen && !closed}
        />
      )}
      {celebrate && <Celebration points={celebrate.points} perfect={celebrate.perfect} onDone={finishCelebration} />}
      {toast && <div className="dt-toast" role="status">{toast}</div>}
    </div>
  )
}

export default function Detective() {
  const { caseId } = useParams()
  useDocumentTitle('Detective Mode')
  return caseId ? <CaseView key={caseId} caseId={caseId} /> : <Lobby />
}
