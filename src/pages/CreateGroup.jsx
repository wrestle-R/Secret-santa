import { useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Shuffle, X, LoaderCircle } from 'lucide-react'
import { motion as Motion } from 'framer-motion'
import { prepareGroup, humanError } from '../lib/exchange'
import { createExchange } from '../lib/store'
import { tap } from '../lib/platform'

export default function CreateGroup() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [names, setNames] = useState([
    { id: 1, name: '' },
    { id: 2, name: '' },
    { id: 3, name: '' },
  ])
  const saving = useRef(false)
  const nextId = useRef(4)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const count = names.filter((entry) => entry.name.trim()).length

  function add() {
    const id = nextId.current++
    setNames((rows) => [...rows, { id, name: '' }])
    requestAnimationFrame(() => document.getElementById('guest-' + id)?.focus())
  }

  async function submit(e) {
    e.preventDefault()
    if (saving.current) return
    const form = e.currentTarget
    const path = window.location.pathname
    let group
    try {
      group = prepareGroup(
        title,
        names.map((entry) => entry.name),
      )
    } catch (err) {
      setError(err.message)
      return
    }
    saving.current = true
    setBusy(true)
    setError('')
    try {
      const id = await createExchange(group)
      if (!form.isConnected || window.location.pathname !== path) return
      tap()
      navigate('/share/' + id, { replace: true })
    } catch (err) {
      setError(humanError(err))
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <section className="paper create">
      <Link className="back" to="/">
        <ArrowLeft /> Home
      </Link>
      <h1>Who’s in?</h1>
      <p>Include yourself if you’re playing, too.</p>
      <form onSubmit={submit} onChange={() => setError('')}>
        <fieldset disabled={busy}>
          <label htmlFor="group">Group name</label>
          <input
            id="group"
            placeholder="e.g. The office party"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
          />
          <div className="label">
            <span>Participants</span>
            <small aria-live="polite">{count < 3 ? 'At least 3 people' : count + ' people'}</small>
          </div>
          {names.map(({ id, name }, index) => (
            <Motion.div
              className="participant"
              key={id}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              layout="position"
              transition={{ duration: 0.22 }}
            >
              <span>{index + 1}</span>
              <input
                value={name}
                maxLength={80}
                placeholder="Name"
                aria-label={'Participant ' + (index + 1)}
                id={'guest-' + id}
                onChange={(e) =>
                  setNames(
                    names.map((item) => (item.id === id ? { id, name: e.target.value } : item)),
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    if (index === names.length - 1) add()
                    else document.getElementById('guest-' + names[index + 1].id).focus()
                  }
                }}
                enterKeyHint="next"
              />
              {names.length > 3 && (
                <button
                  type="button"
                  className="remove"
                  aria-label={'Remove participant ' + (index + 1)}
                  onClick={() => {
                    const next = names[index + 1] ?? names[index - 1]
                    document.getElementById('guest-' + next.id)?.focus()
                    setNames((rows) => rows.filter((item) => item.id !== id))
                    setError('')
                  }}
                >
                  <X />
                </button>
              )}
            </Motion.div>
          ))}
          <button className="add" type="button" onClick={add}>
            <Plus /> Add participant
          </button>
          {error && <p role="alert">{error}</p>}
          <button className="primary" type="submit">
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                Drawing names…
              </>
            ) : (
              <>
                <Shuffle />
                Draw names
              </>
            )}
          </button>
        </fieldset>
      </form>
    </section>
  )
}
