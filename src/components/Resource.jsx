import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, RefreshCw } from 'lucide-react'
import { humanError } from '../lib/exchange'

export default function Resource({ load, id, children }) {
  const [result, setResult] = useState({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      if (active) setResult({ error: { code: 'timeout' } })
    }, 16000)
    load(id)
      .then(
        (data) => {
          if (active) setResult({ data })
        },
        (error) => {
          if (active) setResult({ error })
        },
      )
      .finally(() => clearTimeout(timer))
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [load, id, attempt])
  if (result.error)
    return (
      <section className="paper center">
        <h1>Can’t open this link</h1>
        <p role="alert">{humanError(result.error)}</p>
        {result.error.code !== 'not-found' && (
          <button
            className="secondary"
            onClick={() => {
              setResult({})
              setAttempt(attempt + 1)
            }}
          >
            <RefreshCw /> Try again
          </button>
        )}
        <Link to="/">Back home</Link>
      </section>
    )
  if (!result.data)
    return (
      <p className="line" role="status">
        <LoaderCircle className="spin" /> Opening your exchange…
      </p>
    )
  return children(result.data)
}
