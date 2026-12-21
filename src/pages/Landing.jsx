import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Gift, ShieldCheck } from 'lucide-react'
import { motion as Motion, useReducedMotion } from 'framer-motion'
import { tap, native, exchangePath } from '../lib/platform'

function OpenLink() {
  const navigate = useNavigate()
  const [error, setError] = useState(false)
  function submit(event) {
    event.preventDefault()
    const path = exchangePath(new FormData(event.target).get('link'))
    if (path) navigate(path)
    else setError(true)
  }
  return (
    <details className="open-link">
      <summary>Already have a link?</summary>
      <form onSubmit={submit}>
        <input
          type="url"
          name="link"
          aria-label="Exchange link"
          placeholder="Paste your link here"
          required
          onChange={() => error && setError(false)}
        />
        <button className="secondary">Open</button>
      </form>
      {error && <p role="alert">Paste a Secret Santa reveal or organizer link.</p>}
    </details>
  )
}

export default function Landing() {
  const [shake, setShake] = useState(0)
  const reduced = useReducedMotion()
  return (
    <section className="hero">
      <div className="invitation">
        <h1>
          Secret{' '}
          <span>
            Santa
            <svg aria-hidden viewBox="0 0 332 34">
              <path
                fill="currentColor"
                d="M2 29C72 7 215-13 328 14Q336 18 322 20C188 7 122 17 6 33Q-3 34 2 29Z"
              />
            </svg>
          </span>
        </h1>
        <p>Draw names for your gift exchange and send everyone a personal reveal link.</p>
        <Link className="primary" to="/create">
          <Gift /> Start an exchange <ArrowRight />
        </Link>
        <small>
          <ShieldCheck />
          Free to use. No sign-up needed.
        </small>
        {native && <OpenLink />}
      </div>
      <Motion.button
        className="globe"
        aria-label="Shake the snow globe"
        onClick={() => {
          tap()
          setShake((s) => s + 1)
        }}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.2, 0.9, 0.23, 1] }}
      >
        <Motion.img
          src="/globe.webp"
          fetchPriority="high"
          alt=""
          width="1280"
          height="1254"
          animate={shake && !reduced ? { rotate: [0, -7, 6, -4, 3, -1, 0], y: [0, -9, 0] } : {}}
          transition={{ duration: 0.72 }}
          key={shake}
        />
        {shake > 0 && (
          <span key={'spark' + shake} className="sparkles">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={{ '--angle': i * 15 + 'deg', '--delay': (i % 5) * 0.035 + 's' }} />
            ))}
          </span>
        )}
        <span className="stars" aria-hidden>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <i key={n} />
          ))}
        </span>
      </Motion.button>
    </section>
  )
}
