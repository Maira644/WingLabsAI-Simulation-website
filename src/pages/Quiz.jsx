import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { quiz } from '../api/api'
import { useAuth } from '../context/AuthContext'
import { useDocumentTitle } from '../hooks'
import { ErrorBox, PageHeader, ProgressBar, Spinner } from '../components/ui'
import { QUIZ_QUESTION_COUNTS } from '../config'
import { Confetti, CountUp } from '../components/fx'
import './study.css'
import './quiz.css'

const TONES = {
  blue: {
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.14)',
    border: 'rgba(96, 165, 250, 0.4)',
    top: 'rgba(96, 165, 250, 0.85)',
    soft: 'rgba(96, 165, 250, 0.08)',
  },
  green: {
    color: '#5fe0aa',
    bg: 'rgba(31, 169, 113, 0.14)',
    border: 'rgba(31, 169, 113, 0.4)',
    top: 'rgba(95, 224, 170, 0.85)',
    soft: 'rgba(31, 169, 113, 0.08)',
  },
  amber: {
    color: '#f5b942',
    bg: 'rgba(245, 185, 66, 0.14)',
    border: 'rgba(245, 185, 66, 0.4)',
    top: 'rgba(245, 185, 66, 0.85)',
    soft: 'rgba(245, 185, 66, 0.08)',
  },
  coral: {
    color: '#fb7185',
    bg: 'rgba(251, 113, 133, 0.14)',
    border: 'rgba(251, 113, 133, 0.4)',
    top: 'rgba(251, 113, 133, 0.85)',
    soft: 'rgba(251, 113, 133, 0.08)',
  },
}

export default function Quiz() {
  useDocumentTitle('Quiz')
  const { slug } = useParams()
  const { refresh } = useAuth()
  const [count, setCount] = useState(5)
  const [attempt, setAttempt] = useState(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const start = async () => {
    setBusy(true); setError(null)
    try {
      setAttempt(await quiz.start({ course_slug: slug, count }))
      setIndex(0); setAnswers({}); setResult(null)
    } catch (e) { setError(e) } finally { setBusy(false) }
  }

  const submit = async () => {
    setBusy(true); setError(null)
    try {
      const payload = attempt.questions.map((q) => ({ question_id: q.id, selected_index: answers[q.id] }))
      setResult(await quiz.submit(attempt.attempt_id, payload))
      refresh().catch(() => {})
    } catch (e) { setError(e) } finally { setBusy(false) }
  }

  if (busy && !attempt) return <Spinner label="Preparing your questions… this can take a few seconds." />

  if (result) {
    const tone = result.percent >= 70 ? '' : result.percent >= 40 ? 'mid' : 'low'
    const resTone = result.percent >= 70 ? TONES.green : result.percent >= 40 ? TONES.amber : TONES.coral

    return (
      <div className="qz qz-result qz-results-3d">
        <PageHeader title="Quiz result" />
        <div
          className="card stack qz-score-card"
          style={{
            textAlign: 'center',
            padding: '2rem',
            borderColor: resTone.border,
            borderTop: `2px solid ${resTone.top}`,
            background: `linear-gradient(180deg, ${resTone.soft} 0%, var(--card) 48%)`,
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
          }}
        >
          {result.percent >= 70 && <Confetti />}
          <div className={`score-ring qz-score-ring ${tone}`}><span><CountUp value={result.percent} />%</span></div>
          <h2>{result.score} of {result.total} correct</h2>

          <div className="row qz-result-pills" style={{ justifyContent: 'center', gap: '.6rem' }}>
            <span className="pill amber qz-result-pill">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              +{result.points_awarded} points
            </span>
            <span className="pill blue qz-result-pill">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
              </svg>
              Next difficulty: {result.next_difficulty}
            </span>
          </div>

          <div className="row qz-result-actions" style={{ justifyContent: 'center' }}>
            <button className="btn qz-primary-3d" onClick={() => { setAttempt(null); setResult(null) }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Take another
            </button>
            <Link className="btn btn-ghost" to={`/courses/${slug}`}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to course
            </Link>
          </div>
        </div>

        <h2 style={{ margin: '1.75rem 0 .85rem' }}>Review</h2>
        <div className="stack">
          {result.results.map((r, i) => {
            const isCorrect = r.selected_index === r.correct_index
            const rt = isCorrect ? TONES.green : TONES.coral
            return (
              <div
                className="card qz-review-card"
                key={r.question_id}
                style={{
                  padding: '1.6rem',
                  borderColor: rt.border,
                  borderLeft: `3px solid ${rt.color}`,
                  background: `linear-gradient(180deg, ${rt.soft} 0%, var(--card) 45%)`,
                }}
              >
                <div style={{ marginBottom: '1.5rem', lineHeight: 1.5 }}>
                  <strong>{i + 1}. {r.question_text}</strong>
                </div>
                <div className="qz-review-options" style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
                  {r.options.map((o, oi) => (
                    <div
                      key={oi}
                      className={`opt ${oi === r.correct_index ? 'right' : oi === r.selected_index ? 'wrong' : ''}`}
                      style={{ marginTop: 0 }}
                    >
                      {o}
                    </div>
                  ))}
                </div>
                <p className="muted small" style={{ marginTop: '1.1rem', marginBottom: 0 }}>{r.explanation}</p>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (!attempt) {
    return (
      <div className="qz qz-start">
        <Link to={`/courses/${slug}`} className="small muted qz-back-link" style={{ display: 'inline-block' }}>
          ← Back to course
        </Link>
        <div className="card qz-panel qz-panel-3d">
          <div className="qz-art" aria-hidden="true">
            <div className="qz-art-orbit" />
            <div className="qz-art-badge">
              <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
              </svg>
            </div>
          </div>
          <div className="stack">
          <div>
            <h1 className="qz-title" style={{ marginBottom: '.35rem' }}>Quiz</h1>
            <p className="muted small" style={{ margin: 0 }}>
              Questions are generated fresh every time and adapt to your level.
            </p>
          </div>

          {error && <ErrorBox error={error} />}

          <div>
            <label style={{ marginBottom: '.5rem' }}>Number of questions</label>
            <div className="qz-counts">
              {QUIZ_QUESTION_COUNTS.map((n) => (
                <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>
                  <b>{n}</b>
                  <span>questions</span>
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-block qz-primary-3d qz-start-button" onClick={start} disabled={busy}>
            <span>Start quiz</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>

          <div className="qz-feature-pills" aria-label="Quiz features">
            <span><i>Adaptive</i></span>
            <span><i>Earn points</i></span>
            <span><i>Explanations</i></span>
          </div>
          </div>
        </div>
      </div>
    )
  }

  const q = attempt.questions[index]
  const last = index === attempt.questions.length - 1
  const allAnswered = attempt.questions.every((x) => answers[x.id] !== undefined)
  const pct = Math.round(((index + 1) / attempt.questions.length) * 100)

  return (
    <div className="qz qz-active-3d">
      <div className="qz-active-header">
        <div className="qz-active-title">
          <span className="qz-active-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
            </svg>
          </span>
          <div>
            <h1>Quiz</h1>
            <span className="qz-question-pill">Question {index + 1} of {attempt.questions.length}</span>
          </div>
        </div>
      </div>
      <div className="qz-steps qz-step-rail" style={{ '--qz-progress': `${pct}%` }}>
        {attempt.questions.map((x, i) => (
          <button
            key={x.id} type="button" aria-label={`Question ${i + 1}`} onClick={() => setIndex(i)}
            disabled={i > index && answers[x.id] === undefined}
            className={i === index ? 'now' : answers[x.id] !== undefined ? 'done' : ''}
          >{i + 1}</button>
        ))}
      </div>
      <div className="qz-progress"><ProgressBar value={pct} /></div>
      {error && <ErrorBox error={error} />}
      <div className="card qz-card" key={q.id}>
        {q.topic && <span className="pill amber qz-topic"><i aria-hidden="true" />{q.topic}</span>}
        <h3 className="qz-question">{q.question_text}</h3>
        <div className="qz-options">
          {q.options.map((o, oi) => (
            <button
              key={oi}
              className={`opt ${answers[q.id] === oi ? 'sel' : ''}`}
              aria-pressed={answers[q.id] === oi}
              onClick={() => setAnswers({ ...answers, [q.id]: oi })}
            >
              <b>{String.fromCharCode(65 + oi)}</b>{o}
            </button>
          ))}
        </div>
        <div className="row row-between qz-action-bar">
          <button className="btn btn-ghost qz-back-button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
          {last
            ? <button className="btn qz-next-button" disabled={!allAnswered || busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit'}</button>
            : <button className="btn qz-next-button" disabled={answers[q.id] === undefined} onClick={() => setIndex(index + 1)}>Next</button>}
        </div>
      </div>
    </div>
  )
}