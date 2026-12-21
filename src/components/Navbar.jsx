import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Moon,
  Sun,
  X,
  CircleHelp,
  UsersRound,
  Send,
  Gift,
  Snowflake,
  ArrowRight,
} from 'lucide-react'
import { SystemBars } from '@capacitor/core'
import { native } from '../lib/platform'

export default function Navbar() {
  const dialog = useRef(null)
  const { pathname } = useLocation()
  const [light, setLight] = useState(document.documentElement.dataset.theme === 'light')
  const [snow, setSnow] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    dialog.current.close()
  }, [pathname])
  useEffect(() => {
    const theme = light ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]').content = light ? '#e4f4ef' : '#073e39'
    try {
      localStorage.setItem('theme', theme)
    } catch {
      /* Private browsing */
    }
    if (native) SystemBars.setStyle({ style: theme.toUpperCase() }).catch(() => {})
  }, [light])
  useEffect(() => {
    document.documentElement.dataset.snow = String(snow)
  }, [snow])
  return (
    <header>
      <Link className="brand" to="/">
        <img src="/secret-santa.png" alt="" />
        Secret Santa
      </Link>
      <nav>
        <button
          className="help"
          aria-label="How it works"
          onClick={() => dialog.current.showModal()}
        >
          <CircleHelp />
          <span>How it works</span>
        </button>
        <button
          className="icon weather"
          aria-pressed={snow}
          aria-label="Snowfall"
          title={snow ? 'Pause snowfall' : 'Resume snowfall'}
          onClick={() => setSnow(!snow)}
        >
          <Snowflake />
        </button>
        <button
          className="icon"
          aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
          onClick={() => setLight(!light)}
        >
          {light ? <Moon /> : <Sun />}
        </button>
      </nav>
      <dialog
        ref={dialog}
        className="paper"
        aria-labelledby="help-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="guide">
          <button className="icon" aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
          <h2 id="help-title">How it works</h2>
          <p>
            <UsersRound />
            <span>
              <strong>Add everyone’s name</strong>Include yourself if you’re playing. You need at
              least three people.
            </span>
          </p>
          <p>
            <Gift />
            <span>
              <strong>Draw names</strong>Everyone gives one gift and gets one gift. Nobody draws
              their own name.
            </span>
          </p>
          <p>
            <Send />
            <span>
              <strong>Send each person their link</strong>Or print the QR cards and hand them out.
              Anyone with a link can see that match, so send them privately.
            </span>
          </p>
          {pathname === '/' ? (
            <Link to="/create" className="primary" onClick={() => dialog.current.close()}>
              Start an exchange <ArrowRight />
            </Link>
          ) : (
            <button className="primary" onClick={() => dialog.current.close()}>
              Got it
            </button>
          )}
        </div>
      </dialog>
    </header>
  )
}
