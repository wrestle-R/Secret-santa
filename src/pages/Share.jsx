import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  LoaderCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react'
import {
  native,
  webOrigin,
  revealLink,
  savePdf,
  sendLink,
  isShareCanceled,
  tap,
} from '../lib/platform'
import { loadGroup } from '../lib/store'
import { makeCards, makeQR } from '../lib/cards'
import Resource from '../components/Resource'

const initials = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null

function Invite({ giver, id }) {
  const url = revealLink(id)
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function showQr() {
    setError('')
    try {
      setQr(await makeQR(url))
      dialog.current.showModal()
    } catch {
      setError('QR unavailable. Copy the link instead.')
    }
  }
  async function copy() {
    setError('')
    try {
      await navigator.clipboard.writeText(url)
      tap()
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2200)
    } catch {
      setError('Select the link below to copy it manually.')
    }
  }
  async function share() {
    setError('')
    try {
      await sendLink(url)
    } catch (err) {
      if (!isShareCanceled(err)) setError('Sharing failed. Copy this link instead.')
    }
  }
  return (
    <li>
      <div className="name">
        <span aria-hidden>{initials?.segment(giver.trim()).containing(0)?.segment ?? Array.from(giver.trim())[0]}</span>
        {giver}
      </div>
      <div className="actions">
        <button
          className="secondary"
          aria-label={`${copied ? 'Copied' : 'Copy link for'} ${giver}`}
          onClick={copy}
          aria-live="polite"
        >
          {copied ? (
            <>
              <Check /> Copied
            </>
          ) : (
            <>
              <Copy />
              Copy link
            </>
          )}
        </button>
        {(native || navigator.share) && (
          <button className="icon" onClick={share} title={'Share link for ' + giver}>
            <Share2 />
          </button>
        )}
        <button className="icon" onClick={showQr} title={'Show QR for ' + giver}>
          <QrCode />
        </button>
        <Link
          className="icon"
          to={'/reveal/' + encodeURIComponent(id)}
          target={native ? '_self' : '_blank'}
          rel="noopener"
          title={'Open link for ' + giver}
        >
          <ExternalLink />
        </Link>
      </div>
      {error && (
        <div className="fallback">
          <p role="alert">{error}</p>
          <input
            readOnly
            aria-label={'Personal link for ' + giver}
            value={url}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
      <dialog className="paper" aria-label={'QR for ' + giver} ref={dialog}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="guide center">
          <button className="icon" aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
          <h2>For {giver}</h2>
          {qr && <img className="qr" alt={'QR code for ' + giver} src={qr} />}
          <p>Scan to reveal your match.</p>
        </div>
      </dialog>
    </li>
  )
}

function Group({ group: { name, assignments } }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const downloading = useRef(false)
  async function download() {
    if (downloading.current) return
    downloading.current = true
    setBusy(true)
    setError('')
    try {
      await savePdf(
        await makeCards(assignments.map((item) => ({ ...item, url: revealLink(item.id) }))),
        name,
      )
    } catch (err) {
      if (!isShareCanceled(err))
        setError('Couldn’t save the cards. Try again or share the individual links.')
    } finally {
      downloading.current = false
      setBusy(false)
    }
  }
  return (
    <section className="paper share">
      <Link to="/" className="back">
        <ArrowLeft /> Home
      </Link>
      <h1>{name}</h1>
      {assignments.length === 0 ? (
        <p>
          No names were drawn for this group. <Link to="/create">Start again</Link>
        </p>
      ) : (
        <>
          <p>Send each person their own link or QR code. Keep this page for yourself.</p>
          {native && (
            <details className="organizer">
              <summary>Save your organizer link</summary>
              <p>
                Copy this address to your notes to come back later. Anyone with it can open every
                link.
              </p>
              <input
                readOnly
                aria-label="Organizer link"
                value={webOrigin + window.location.pathname}
                onFocus={(e) => e.target.select()}
              />
            </details>
          )}
          <div className="toolbar">
            <strong>{assignments.length} participants</strong>
            <button className="secondary pdf" disabled={busy} onClick={download}>
              {busy ? (
                <>
                  <LoaderCircle className="spin" />
                  Preparing…
                </>
              ) : (
                <>
                  <Download />
                  {native ? 'Share PDF' : 'Download PDF'}
                </>
              )}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <ul>
            {assignments.map((item) => (
              <Invite key={item.id} {...item} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default function Share() {
  const { groupId } = useParams()
  return (
    <Resource id={groupId} load={loadGroup}>
      {(group) => <Group group={group} />}
    </Resource>
  )
}
