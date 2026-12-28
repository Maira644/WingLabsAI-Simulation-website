import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { GOOGLE_CLIENT_ID, GOOGLE_SCRIPT_URL } from '../config'

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_URL
    script.async = true
    script.onload = resolve
    script.onerror = () => { script.remove(); reject(new Error('load failed')) }
    document.head.appendChild(script)
  })
}

// Google's official "Continue with Google" button.
export default function GoogleButton({ onSuccess, onError }) {
  const { loginWithGoogle } = useAuth()
  const box = useRef(null)
  const latest = useRef({})
  latest.current = { loginWithGoogle, onSuccess, onError }
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined
    let alive = true
    loadGoogle()
      .then(() => {
        if (!alive || !box.current) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            const { loginWithGoogle: signIn, onSuccess: done, onError: fail } = latest.current
            try {
              await signIn(credential)
              done()
            } catch (err) {
              fail(err.message)
            }
          },
        })
        window.google.accounts.id.renderButton(box.current, {
          theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular',
          width: Math.min(400, box.current.offsetWidth),
        })
      })
      .catch(() => alive && setFailed(true))
    return () => { alive = false }
  }, [])

  if (!GOOGLE_CLIENT_ID) return null

  return (
    <>
      <p className="muted small" style={{ margin: '1rem 0 .75rem', textAlign: 'center' }}>or</p>
      {failed
        ? <p className="muted small" style={{ textAlign: 'center' }}>Google sign-in could not load. Check your connection and refresh.</p>
        : <div ref={box} style={{ display: 'flex', justifyContent: 'center', minHeight: 44, colorScheme: 'light' }} />}
    </>
  )
}
