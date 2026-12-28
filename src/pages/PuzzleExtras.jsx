// The plane moves one leg along the route with every guess
export function FlightPath({ p }) {
  const won = p.status === 'won'
  const at = won ? 100 : (p.guesses.length / p.max_guesses) * 100
  return (
    <div className={`dp-sky ${p.status}`} role="img" aria-label={`${p.guesses.length} of ${p.max_guesses} guesses used`}>
      <span>DEP</span>
      <div className="dp-route" style={{ '--at': `${at}%` }}>
        <i className="dp-trail" />
        <b className="dp-plane">✈</b>
      </div>
      <span>{won ? 'LANDED' : 'ARR'}</span>
    </div>
  )
}

// One blip lights up for every letter locked in
export function Radar({ revealed }) {
  const found = revealed.filter(Boolean).length
  return (
    <div className="dp-radar-box">
      <div className="dp-radar" aria-hidden="true">
        {revealed.map((l, i) => {
          if (!l) return null
          const a = (i / revealed.length) * Math.PI * 2
          const r = 22 + (i % 3) * 9
          return <b key={i} style={{ left: `${50 + Math.cos(a) * r}%`, top: `${50 + Math.sin(a) * r}%` }}>{l}</b>
        })}
      </div>
      <p>{found} of {revealed.length} letters on radar</p>
    </div>
  )
}

const RANK = { absent: 1, present: 2, correct: 3 }

export function Keyboard({ guesses, onType, onDelete }) {
  const best = {}
  guesses.forEach((g) => [...g.guess.toUpperCase()].forEach((ch, i) => {
    if ((RANK[g.letters[i]] || 0) > (RANK[best[ch]] || 0)) best[ch] = g.letters[i]
  }))
  return (
    <div className="dp-kb">
      {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫'].map((line) => (
        <div key={line}>
          {[...line].map((ch) => (
            <button
              key={ch}
              type="button"
              className={`dp-key ${best[ch] ? `dp-${best[ch]}` : ''}`}
              aria-label={ch === '⌫' ? 'Delete' : `${ch} ${best[ch] || ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => (ch === '⌫' ? onDelete() : onType(ch))}
            >
              {ch}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
