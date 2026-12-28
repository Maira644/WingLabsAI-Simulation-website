import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ai, courses } from '../api/api'
import { useAsync, useDocumentTitle } from '../hooks'
import { Async, ErrorBox, LanguageToggle, Spinner } from '../components/ui'
import Markdown from '../components/Markdown'
import { DEFAULT_LANGUAGE } from '../config'
import './studylab.css'

// WingLabs aviation-tech accent mapping per study mode
const TONES = {
  blue: {
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.16)',
    border: 'rgba(96, 165, 250, 0.45)',
    soft: 'rgba(96, 165, 250, 0.08)',
  },
  green: {
    color: '#5fe0aa',
    bg: 'rgba(31, 169, 113, 0.16)',
    border: 'rgba(31, 169, 113, 0.45)',
    soft: 'rgba(31, 169, 113, 0.08)',
  },
  amber: {
    color: '#f5b942',
    bg: 'rgba(245, 185, 66, 0.16)',
    border: 'rgba(245, 185, 66, 0.45)',
    soft: 'rgba(245, 185, 66, 0.08)',
  },
  coral: {
    color: '#fb7185',
    bg: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.45)',
    soft: 'rgba(251, 113, 133, 0.08)',
  },
}

// kind: chat = back-and-forth, text = one answer, cards = flashcards, tree = concept map
const MODES = {
  tutor: { pop: '#2dd4bf', label: 'AI Tutor', kind: 'chat', tone: 'blue', hint: 'Ask anything about this course.', placeholder: 'Ask a question…' },
  case: { pop: '#4ade80', label: 'Case study', kind: 'chat', tone: 'amber', hint: 'Work through a real-world case. Press Start, then answer the AI.', placeholder: 'Your answer…', canStartEmpty: true },
  debate: { pop: '#a3e635', label: 'Debate', kind: 'chat', tone: 'coral', hint: 'Argue a position and the AI will challenge it.', placeholder: 'Your argument…' },
  teachback: { pop: '#facc15', label: 'Teach back', kind: 'chat', tone: 'green', hint: 'Explain a topic in your own words and get feedback.', placeholder: 'Explain it as if teaching a friend…' },
  reverse: { pop: '#fbbf24', label: 'Reverse teacher', kind: 'chat', tone: 'green', hint: 'You are the teacher: the AI asks curious questions.', placeholder: 'Teach the AI something from this course…' },
  roadmap: { pop: '#fb923c', label: 'Study roadmap', kind: 'text', tone: 'amber', hint: 'A step-by-step plan based on this course.' },
  weakness: { pop: '#fb7a5c', label: 'My weak spots', kind: 'text', tone: 'coral', hint: 'Uses your past quiz mistakes to find what to revise.' },
  notes: { pop: '#fb7185', label: 'Notes review', kind: 'text', tone: 'blue', hint: 'Paste your notes and get them checked.', needsInput: true, placeholder: 'Paste your notes here…' },
  flashcards: { pop: '#f472b6', label: 'Flashcards', kind: 'cards', tone: 'amber', hint: 'Cards generated from the course. Click a card to flip it.' },
  map: { pop: '#e879f9', label: 'Concept map', kind: 'tree', tone: 'green', hint: 'The main ideas and how they branch.' },
}

function ModeIcon({ mode, size = 15 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { flexShrink: 0 },
  }

  switch (mode) {
    case 'tutor':
      return <svg {...props}><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z" /></svg>
    case 'case':
      return <svg {...props}><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></svg>
    case 'debate':
      return <svg {...props}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
    case 'teachback':
      return <svg {...props}><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
    case 'reverse':
      return <svg {...props}><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></svg>
    case 'roadmap':
      return <svg {...props}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></svg>
    case 'weakness':
      return <svg {...props}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>
    case 'notes':
      return <svg {...props}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
    case 'flashcards':
      return <svg {...props}><rect x="2" y="6" width="16" height="12" rx="2" /><path d="M6 2h14a2 2 0 0 1 2 2v10" /></svg>
    case 'map':
      return <svg {...props}><circle cx="12" cy="5" r="2.5" /><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M12 7.5V12m0 0l-6 4.5m6-4.5l6 4.5" /></svg>
    default:
      return null
  }
}

// All study modes side by side in one straight row
function ModeRow({ mode, setMode }) {
  const keys = Object.keys(MODES)
  const onKeyDown = (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const i = (keys.indexOf(mode) + d + keys.length) % keys.length
    setMode(keys[i])
    e.currentTarget.querySelectorAll('button')[i].focus()
  }
  return (
    <div className="sl-row">
    <div className="sl-dock" role="tablist" aria-label="Study mode" onKeyDown={onKeyDown} style={{ '--n': keys.indexOf(mode), '--c': MODES[mode].pop }}>
      <i className="sl-glide" aria-hidden="true" />
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={k === mode}
          tabIndex={k === mode ? 0 : -1}
          className="sl-card"
          style={{ '--c': MODES[k].pop }}
          onClick={() => setMode(k)}
        >
          <span className="sl-icon"><ModeIcon mode={k} size={26} /></span>
          <span>{MODES[k].label}</span>
        </button>
      ))}
    </div>
    </div>
  )
}

// Live 3D study bot: looks at the cursor, blinks, thinks while the AI works, waves when clicked
function StudyBot({ busy, label }) {
  const ref = useRef(null)
  const [wave, setWave] = useState(0)
  useEffect(() => {
    const look = (e) => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const clamp = (n) => Math.max(-1, Math.min(1, n))
      el.style.setProperty('--x', clamp((e.clientX - r.left - r.width / 2) / 450).toFixed(2))
      el.style.setProperty('--y', clamp((e.clientY - r.top - r.height / 2) / 350).toFixed(2))
    }
    window.addEventListener('pointermove', look, { passive: true })
    return () => window.removeEventListener('pointermove', look)
  }, [])

  return (
    <div className="sl-botwrap">
      <p className="sl-say" role="status">{busy ? 'Let me think…' : wave ? 'Hi! Let’s study together.' : `Ready for ${label}?`}</p>
      <button type="button" ref={ref} className={`sl-bot ${busy ? 'busy' : ''}`} aria-label="Say hi to the study bot" onClick={() => setWave((n) => n + 1)}>
        <span className="sl-float">
          <span className="sl-head">
            {Array.from({ length: 10 }, (_, i) => <i key={i} className="sl-slab" style={{ '--z': `${i * 4 - 20}px` }} />)}
            <span className="sl-face"><i className="sl-eye" /><i className="sl-eye" /><i className="sl-mouth" /></span>
            <i className="sl-ear l" /><i className="sl-ear r" /><i className="sl-antenna" />
          </span>
          <span className="sl-body"><i /></span>
          <i className="sl-arm l" /><i key={wave} className="sl-arm r" />
        </span>
        <i className="sl-pad" />
      </button>
    </div>
  )
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

function Flashcards({ cards }) {
  const [flipped, setFlipped] = useState({})
  const total = cards.length
  const flippedCount = Object.values(flipped).filter(Boolean).length
  const allFlipped = total > 0 && flippedCount === total

  const toggle = (i) => setFlipped((f) => ({ ...f, [i]: !f[i] }))
  const toggleAll = () => {
    if (allFlipped) {
      setFlipped({})
    } else {
      const next = {}
      cards.forEach((_, i) => { next[i] = true })
      setFlipped(next)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Top toolbar: progress + flip all */}
      <div className="row row-between" style={{ alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
          <span
            className="pill"
            style={{
              fontSize: '.78rem',
              fontWeight: 600,
              color: TONES.amber.color,
              background: TONES.amber.bg,
              borderColor: TONES.amber.border,
            }}
          >
            {flippedCount} / {total} flipped
          </span>
          <div style={{ width: 140, height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${total ? Math.round((flippedCount / total) * 100) : 0}%`,
                height: '100%',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #f5b942, #5fe0aa)',
                transition: 'width .25s ease',
              }}
            />
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '.4rem .85rem', fontSize: '.84rem', borderColor: 'rgba(245, 185, 66, 0.3)', color: '#f5b942' }}
          onClick={toggleAll}
        >
          {allFlipped ? 'Reset all' : 'Flip all'}
        </button>
      </div>

      {/* Cards grid: responsive 4-up */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
          gap: '1.1rem',
        }}
      >
        {cards.map((c, i) => {
          const isFlipped = !!flipped[i]
          return (
            <div
              key={i}
              className={`flip ${isFlipped ? 'on' : ''}`}
              onClick={() => toggle(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggle(i)}
              style={{ cursor: 'pointer', minHeight: 195 }}
            >
              <div className="flip-inner" style={{ height: '100%' }}>
                {/* Front: Question */}
                <div
                  className="face"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'stretch',
                    textAlign: 'left',
                    padding: '1.15rem 1.25rem',
                    background: 'linear-gradient(160deg, rgba(30, 41, 74, 0.92) 0%, rgba(16, 22, 42, 0.96) 100%)',
                    border: '1px solid rgba(245, 185, 66, 0.25)',
                    borderTop: '2px solid rgba(245, 185, 66, 0.75)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22)',
                  }}
                >
                  <div className="row row-between" style={{ alignItems: 'center' }}>
                    <span
                      className="pill"
                      style={{
                        fontSize: '.7rem',
                        padding: '.15rem .55rem',
                        color: TONES.amber.color,
                        background: TONES.amber.bg,
                        borderColor: TONES.amber.border,
                      }}
                    >
                      Question
                    </span>
                    <span className="muted small" style={{ fontSize: '.72rem', fontWeight: 600 }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <strong style={{ fontSize: '.95rem', lineHeight: 1.45, margin: '.85rem 0', color: '#f1f5f9' }}>
                    {c.q}
                  </strong>

                  <div className="muted small" style={{ fontSize: '.72rem', display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                    <RefreshIcon />
                    Click to reveal answer
                  </div>
                </div>

                {/* Back: Answer */}
                <div
                  className="face back"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'stretch',
                    textAlign: 'left',
                    padding: '1.15rem 1.25rem',
                    background: 'linear-gradient(155deg, rgba(16, 62, 52, 0.96) 0%, rgba(15, 30, 56, 0.98) 100%)',
                    border: '1px solid rgba(95, 224, 170, 0.4)',
                    borderTop: '2px solid rgba(95, 224, 170, 0.85)',
                    boxShadow: '0 10px 28px rgba(31, 169, 113, 0.16)',
                  }}
                >
                  <div className="row row-between" style={{ alignItems: 'center' }}>
                    <span
                      className="pill"
                      style={{
                        fontSize: '.7rem',
                        padding: '.15rem .55rem',
                        background: TONES.green.bg,
                        color: TONES.green.color,
                        border: `1px solid ${TONES.green.border}`,
                      }}
                    >
                      Answer
                    </span>
                    <span className="muted small" style={{ fontSize: '.72rem', fontWeight: 600 }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div style={{ fontSize: '.9rem', lineHeight: 1.5, margin: '.85rem 0', color: '#e6fff5' }}>
                    {c.a}
                  </div>

                  <div className="small" style={{ fontSize: '.72rem', color: 'rgba(95, 224, 170, 0.8)', display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                    <RefreshIcon />
                    Click to flip back
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ConceptTree({ tree }) {
  const branchColors = [TONES.blue, TONES.green, TONES.amber, TONES.coral]
  return (
    <div
      className="card"
      style={{
        borderColor: TONES.green.border,
        background: `linear-gradient(180deg, ${TONES.green.soft} 0%, var(--card) 45%)`,
      }}
    >
      <h2 style={{ color: '#e6fff5', marginBottom: '1rem' }}>{tree.title}</h2>
      <ul className="tree">
        {tree.branches.map((b, i) => {
          const t = branchColors[i % branchColors.length]
          return (
            <li key={i} className="branch" style={{ marginBottom: '.85rem' }}>
              <strong style={{ color: t.color }}>{b.label}</strong>
              <ul>
                {b.points.map((p, j) => <li key={j}>{p}</li>)}
              </ul>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function StudyLab() {
  useDocumentTitle('AI Study Lab')
  const [params, setParams] = useSearchParams()
  const list = useAsync(() => courses.list(), [])
  const [mode, setMode] = useState('tutor')
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE)
  const [messages, setMessages] = useState([])   // chat + text output: { role: 'ai'|'student', text }
  const [result, setResult] = useState(null)     // cards / tree
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const abortRef = useRef(null)
  const endRef = useRef(null)

  const courseSlug = params.get('course') || list.data?.[0]?.slug || ''
  const courseTitle = list.data?.find((c) => c.slug === courseSlug)?.title || 'this course'
  const cfg = MODES[mode]
  const activeTone = { color: cfg.pop, bg: `${cfg.pop}29`, border: `${cfg.pop}73`, soft: `${cfg.pop}1f` }

  const reset = () => { abortRef.current?.abort(); setMessages([]); setResult(null); setError(null); setInput(''); setBusy(false); setCopied(false) }
  useEffect(reset, [mode, courseSlug])
  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages])

  const run = async (studentText, base = messages) => {
    if (!courseSlug) return
    const history = base.map((m) => ({ role: m.role, text: m.text }))
    const turn = studentText ? [{ role: 'student', text: studentText }] : []
    setError(null); setBusy(true); setInput(''); setCopied(false)
    try {
      if (cfg.kind === 'cards' || cfg.kind === 'tree') {
        const res = await ai.lab({ mode, course_slug: courseSlug, language })
        setResult(res)
      } else {
        setMessages([...base, ...turn, { role: 'ai', text: '' }])
        const controller = new AbortController(); abortRef.current = controller
        await ai.labStream({ mode, course_slug: courseSlug, text: studentText, history, language }, (piece) => {
          setMessages((m) => { const copy = m.slice(); copy[copy.length - 1] = { role: 'ai', text: copy[copy.length - 1].text + piece }; return copy })
        }, controller.signal)
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        setError(e)
        setMessages((m) => (m.length && m[m.length - 1].role === 'ai' && !m[m.length - 1].text ? m.slice(0, -1) : m))
        if (studentText) setInput(studentText)
      }
    } finally { setBusy(false) }
  }

  const send = (e) => { e.preventDefault(); if (input.trim() && !busy) run(input.trim()) }

  const copyLastAi = async () => {
    const last = [...messages].reverse().find((m) => m.role === 'ai' && m.text)
    if (!last) return
    try {
      await navigator.clipboard.writeText(last.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* ignore clipboard errors */ }
  }

  const hasAiOutput = messages.some((m) => m.role === 'ai' && m.text)

  return (
    <>
      <div className="sl-page" style={{ '--c': cfg.pop }}>
      <header className="sl-hero">
        <div>
          <h1>AI Study Lab</h1>
          <p>Practise and revise with an AI that only uses your course material.</p>
        </div>
        <StudyBot busy={busy} label={cfg.label} />
      </header>
      <Async state={list}>{(all) => (
        all.length === 0 ? <p className="muted">No courses available yet.</p> : (
          <div className="stack" style={{ width: '100%' }}>
            <div className="row" style={{ flexWrap: 'wrap', gap: '.75rem' }}>
              <select
                style={{
                  maxWidth: 320,
                  colorScheme: 'dark',
                  background: 'linear-gradient(90deg, rgba(96, 165, 250, 0.14) 0%, rgba(20, 29, 54, 0.9) 100%)',
                  borderColor: 'rgba(96, 165, 250, 0.4)',
                }}
                value={courseSlug}
                onChange={(e) => setParams({ course: e.target.value })}
                aria-label="Course"
              >
                {all.map((c) => (
                  <option key={c.slug} value={c.slug} style={{ backgroundColor: '#141d36', color: '#eef1fb' }}>
                    {c.title}
                  </option>
                ))}
              </select>
              <LanguageToggle value={language} onChange={setLanguage} />
            </div>

            <ModeRow mode={mode} setMode={setMode} />

            <p className="muted" style={{ margin: '.25rem 0', textAlign: 'center' }}>{cfg.hint}</p>
            {error && <ErrorBox error={error} />}

            {(cfg.kind === 'chat' || cfg.kind === 'text') && (
              <div
                key={mode}
                className="card sl-panel"
                style={{
                  '--c': activeTone.color,
                  padding: '1.5rem',
                  maxWidth: 920,
                  width: '100%',
                  margin: '0 auto',
                  borderColor: activeTone.border,
                  background: `linear-gradient(180deg, ${activeTone.soft} 0%, var(--card) 35%)`,
                }}
              >
                {/* Mode header bar */}
                <div
                  className="row row-between"
                  style={{
                    alignItems: 'center',
                    paddingBottom: '.9rem',
                    marginBottom: '1rem',
                    borderBottom: '1px solid var(--line)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: activeTone.bg,
                        color: activeTone.color,
                        border: `1px solid ${activeTone.border}`,
                      }}
                    >
                      <ModeIcon mode={mode} size={15} />
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '.95rem', lineHeight: 1.2, color: activeTone.color }}>{cfg.label}</div>
                      <div className="muted small" style={{ fontSize: '.75rem' }}>{courseTitle}</div>
                    </div>
                  </div>
                </div>

                <div className="chat" style={{ minHeight: messages.length === 0 ? 220 : undefined, justifyContent: messages.length === 0 ? 'center' : undefined }}>
                  {messages.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--muted)' }}>
                      <div className="sl-core" aria-hidden="true"><b /><b /><b /></div>
                      <p style={{ marginBottom: '.35rem', color: 'var(--text)', fontWeight: 500 }}>
                        {cfg.label}
                      </p>
                      <p className="small" style={{ margin: 0 }}>
                        {cfg.kind === 'chat'
                          ? cfg.canStartEmpty
                            ? `Press Start below to begin a case study on ${courseTitle}.`
                            : `Ask a question about ${courseTitle} to get started.`
                          : `Click Generate below to create your ${cfg.label.toLowerCase()} for ${courseTitle}.`}
                      </p>
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} className={`bubble ${m.role === 'student' ? 'me' : ''}`}>
                      {m.role === 'ai' ? (m.text ? <Markdown>{m.text}</Markdown> : <span className="sl-dots" role="status" aria-label="Thinking"><i /><i /><i /></span>) : m.text}
                    </div>
                  ))}
                  <div ref={endRef} />
                </div>

                {cfg.kind === 'chat' && (
                  <form className="row" style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--line)' }} onSubmit={send}>
                    {cfg.canStartEmpty && messages.length === 0 && (
                      <button type="button" className="btn" disabled={busy} onClick={() => run('')}>Start</button>
                    )}
                    <input
                      style={{ flex: 1, minWidth: 200 }}
                      placeholder={cfg.placeholder}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={busy}
                    />
                    <button className="btn" disabled={busy || !input.trim()}>Send</button>
                  </form>
                )}

                {cfg.kind === 'text' && (
                  <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--line)' }}>
                    {cfg.needsInput && (
                      <textarea placeholder={cfg.placeholder} value={input} onChange={(e) => setInput(e.target.value)} disabled={busy} />
                    )}
                    <div
                      className="row row-between"
                      style={{ marginTop: cfg.needsInput ? '.75rem' : 0, alignItems: 'center', gap: '.75rem' }}
                    >
                      <button
                        className="btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem' }}
                        disabled={busy || (cfg.needsInput && !input.trim())}
                        onClick={() => run(cfg.needsInput ? input.trim() : '', [])}
                      >
                        {!busy && messages.length > 0 && <RefreshIcon />}
                        {busy ? 'Working…' : messages.length ? 'Generate again' : 'Generate'}
                      </button>

                      {hasAiOutput && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '.4rem .85rem', fontSize: '.84rem', display: 'inline-flex', alignItems: 'center', gap: '.4rem' }}
                          onClick={copyLastAi}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                          {copied ? 'Copied!' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {(cfg.kind === 'cards' || cfg.kind === 'tree') && (
              <>
                <div>
                  <button
                    className="btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem' }}
                    disabled={busy}
                    onClick={() => run('')}
                  >
                    {!busy && result && <RefreshIcon />}
                    {result ? 'Generate again' : 'Generate'}
                  </button>
                </div>
                {busy && <Spinner label="The AI is working on it…" />}
                <div className="sl-results" style={{ maxWidth: 1120, width: '100%', margin: '0 auto' }}>
                  {!busy && mode === 'flashcards' && result?.cards?.length > 0 && <Flashcards cards={result.cards} />}
                  {!busy && mode === 'map' && result?.tree && <ConceptTree tree={result.tree} />}
                </div>
              </>
            )}
          </div>
        )
      )}</Async>
    </div>
    </>
  )
}