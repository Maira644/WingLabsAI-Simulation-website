// A spinning 3D rocket that gets assembled piece by piece as letters are found.
const PARTS = ['Engine', 'Fuel tank', 'Cabin', 'Nose cone']

const Face = () => (
  <svg viewBox="0 0 80 160" aria-hidden="true">
    <path className="p0" d="M26 118L8 148V156L30 142H50L72 156V148L54 118Z M32 142H48L44 154H36Z" />
    <path className="p1" d="M26 82H54V142H26Z" />
    <path className="p2" d="M26 44H54V82H26Z" />
    <path className="p3" d="M40 4C50 14 54 28 54 44H26C26 28 30 14 40 4Z" />
    <circle className="p2 window" cx="40" cy="62" r="8" />
  </svg>
)

export default function LaunchBay({ p }) {
  const found = p.revealed.filter(Boolean).length
  const built = p.status === 'won' ? 4 : Math.floor((found / p.length) * 4)
  return (
    <div className={`lb lb-${p.status} built-${built}`} role="img" aria-label={`Rocket: ${built} of 4 parts assembled`}>
      <i className="lb-planet" />
      <div className="lb-lift">
        <div className="lb-rocket">
          {[0, 45, 90, 135].map((a) => <div key={a} style={{ transform: `rotateY(${a}deg)` }}><Face /></div>)}
        </div>
        <i className="lb-flame" />
      </div>
      <ol>
        {PARTS.map((name, i) => <li key={name} className={i < built ? 'on' : ''}>{name}</li>).reverse()}
      </ol>
      <p>{p.status === 'won' ? 'Liftoff!' : p.status === 'lost' ? 'Launch scrubbed' : 'Find letters to build the rocket'}</p>
    </div>
  )
}
