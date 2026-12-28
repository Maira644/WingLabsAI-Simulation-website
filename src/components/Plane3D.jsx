// A floating aircraft in a 3D scene: it banks and bobs, has a soft shadow on the "ground",
// radar rings under it and tilts a little with the mouse (the parent sets --px and --py).
const Shape = ({ shadow }) => (
  <svg viewBox="0 0 300 300" width="100%" height="100%" aria-hidden="true">
    {!shadow && (
      <defs>
        <linearGradient id="plBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9fb7ea" />
          <stop offset=".5" stopColor="#f4f8ff" />
          <stop offset="1" stopColor="#9fb7ea" />
        </linearGradient>
        <linearGradient id="plWing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8f0ff" />
          <stop offset="1" stopColor="#6f95e8" />
        </linearGradient>
        <clipPath id="plClip">
          <path d="M150 20C160 20 164 50 164 90L164 230C164 250 158 270 150 282C142 270 136 250 136 230L136 90C136 50 140 20 150 20Z" />
        </clipPath>
      </defs>
    )}
    <g fill={shadow ? '#000' : 'url(#plWing)'}>
      <path d="M136 118L22 188L22 206L136 176Z" />
      <path d="M164 118L278 188L278 206L164 176Z" />
      <path d="M139 246L98 268L98 278L141 266Z" />
      <path d="M161 246L202 268L202 278L159 266Z" />
    </g>
    <path d="M150 20C160 20 164 50 164 90L164 230C164 250 158 270 150 282C142 270 136 250 136 230L136 90C136 50 140 20 150 20Z" fill={shadow ? '#000' : 'url(#plBody)'} />
    {!shadow && (
      <>
        <g clipPath="url(#plClip)">
          <rect x="146" y="60" width="8" height="230" fill="#f5c542" />
          <rect x="136" y="60" width="28" height="6" fill="#2b7bff" opacity=".85" />
        </g>
        <path d="M150 32C156 32 158 46 157 56L143 56C142 46 144 32 150 32Z" fill="#14264f" />
        <ellipse cx="82" cy="172" rx="8" ry="18" fill="#53688f" />
        <ellipse cx="218" cy="172" rx="8" ry="18" fill="#53688f" />
        <path d="M30 194L132 168M270 194L168 168" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export default function Plane3D() {
  return (
    <div className="pl-stage" aria-hidden="true">
      <i className="pl-ring r1" />
      <i className="pl-ring r2" />
      <i className="pl-trail t1" />
      <i className="pl-trail t2" />
      <div className="pl-shadow"><Shape shadow /></div>
      <div className="pl-fly"><Shape /></div>
    </div>
  )
}
