import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Gift, EyeOff } from 'lucide-react'
import { motion as Motion } from 'framer-motion'
import Resource from '../components/Resource'
import { loadMatch } from '../lib/store'
import { tap } from '../lib/platform'

function Present({ match: { groupName, giver, receiver } }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="paper center reveal">
      {open && (
        <div aria-hidden className="confetti">
          {Array.from({ length: 30 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + '%',
                animationDelay: (i % 9) * 0.048 + 's',
                animationDuration: 1.1 + (i % 5) * 0.15 + 's',
              }}
            />
          ))}
        </div>
      )}
      <img src="/globe.webp" alt="" width="166" />
      <p>{groupName}</p>
      <h1>Hi, {giver}!</h1>
      <div aria-live="polite">
        {open ? (
          <Motion.div
            initial={{ opacity: 0, scale: 0.76, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 245, damping: 17 }}
          >
            <p>You’re getting a gift for</p>
            <h2>{receiver}</h2>
            <p>Keep it a secret until the exchange!</p>
          </Motion.div>
        ) : (
          <p>Ready to find out who you’re shopping for?</p>
        )}
      </div>
      <button
        className={open ? 'secondary' : 'primary'}
        onClick={() => {
          tap()
          setOpen(!open)
        }}
      >
        {open ? (
          <>
            <EyeOff />
            Hide match
          </>
        ) : (
          <>
            <Gift />
            Reveal my match
          </>
        )}
      </button>
    </section>
  )
}

export default function Reveal() {
  const { assignmentId } = useParams()
  return (
    <Resource load={loadMatch} id={assignmentId}>
      {(match) => <Present match={match} />}
    </Resource>
  )
}
