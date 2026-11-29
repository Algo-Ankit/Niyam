/*
 * H1bEmployerCard: "Does this employer sponsor H-1B?" A guided card that explains what the USCIS
 * H-1B Employer Data Hub shows, gives three tips for reading it, and sends the student there.
 * Appears in the Student toolkit, "Employer checks" tab (first card).
 * Props: none. No bundled employer data and no network calls: the employer name never leaves the
 * browser except through the student's own clipboard and the new tab they open.
 * "Search there" copies a short form of the name (see hub.ts searchTerm) and opens the hub, which
 * has its own employer search.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../../components/Icon'
import { CAP_GAP_CITATION, CAP_GAP_URL, HUB_ABOUT_URL, HUB_URL, NAME_MAX, searchTerm } from './hub'
import './h1b.css'

type Status =
  | { kind: 'idle' }
  | { kind: 'empty' }
  | { kind: 'copied'; term: string }
  | { kind: 'typed'; term: string }
  | { kind: 'blocked'; term: string }

const TIPS = [
  {
    title: 'Search part of the name',
    body: 'The hub keeps one spelling per tax ID, often the legal name, and one row per address.',
  },
  {
    title: 'Read recent years',
    body: 'A fiscal year runs Oct 1 to Sep 30 and counts the decision date, not the filing date.',
  },
  {
    title: 'Look at New employment',
    body: 'USCIS counts workers moving into H-1B from another status, such as F-1, in that column.',
  },
] as const

export function H1bEmployerCard() {
  const uid = useId()
  const titleId = `${uid}-title`
  const inputId = `${uid}-name`
  const hintId = `${uid}-hint`
  const statusId = `${uid}-status`

  const [name, setName] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  // Bumped on every submit so the status line replays its short entrance even for the same text.
  const [beat, setBeat] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = searchTerm(name)
    setBeat((n) => n + 1)
    if (!term) {
      setStatus({ kind: 'empty' })
      inputRef.current?.focus()
      return
    }

    // Start the copy while this page still has focus; Chrome refuses clipboard writes from a
    // document that has lost focus to the new tab.
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(term).then(
          () => true,
          () => false,
        )
      : Promise.resolve(false)

    // Opened in the submit handler so it counts as a user gesture; opener is cut for safety.
    const tab = window.open(HUB_URL, '_blank')
    if (tab) tab.opener = null

    void copy.then((ok) => {
      if (!mounted.current) return
      if (!tab) setStatus({ kind: 'blocked', term })
      else setStatus(ok ? { kind: 'copied', term } : { kind: 'typed', term })
    })
  }

  const invalid = status.kind === 'empty'

  return (
    <section className="h1b" aria-labelledby={titleId}>
      <header className="h1b-band">
        <span className="h1b-code">Employer check</span>
        <span className="h1b-band-title">H-1B / Official data</span>
      </header>

      <div className="h1b-body">
        <div className="h1b-main">
          <div className="h1b-intro">
            <span className="h1b-seal" aria-hidden="true">
              <Icon name="document" />
            </span>
            <h3 id={titleId} className="h1b-title">
              Does this employer sponsor H-1B?
            </h3>
            <p className="h1b-lede">
              USCIS lists the employers that filed H-1B petitions, year by year, with how many
              workers were approved and denied.
            </p>
          </div>

          <a className="btn btn-primary h1b-open" href={HUB_URL} target="_blank" rel="noopener noreferrer">
            Open the H-1B Employer Data Hub
            <Icon name="external" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>

          <form className="h1b-search" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor={inputId}>
                Employer name
              </label>
              <div className="h1b-row">
                <input
                  ref={inputRef}
                  id={inputId}
                  className="input"
                  type="text"
                  inputMode="text"
                  autoComplete="organization"
                  spellCheck={false}
                  maxLength={NAME_MAX}
                  placeholder="For example, Acme Labs"
                  value={name}
                  aria-invalid={invalid || undefined}
                  aria-describedby={`${hintId} ${statusId}`}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (status.kind === 'empty') setStatus({ kind: 'idle' })
                  }}
                />
                <button className="btn btn-secondary h1b-go" type="submit">
                  Search there
                  <Icon name="forward" />
                </button>
              </div>
            </div>
            <p id={hintId} className="h1b-hint">
              We copy the name and open the hub. Paste it into its employer search.
            </p>
            <p id={statusId} className="h1b-status" role="status" aria-live="polite">
              {status.kind !== 'idle' && (
                <span key={beat} className={`h1b-status-line is-${status.kind}`}>
                  <Icon name={status.kind === 'copied' ? 'check' : 'alert'} />
                  <StatusText status={status} />
                </span>
              )}
            </p>
          </form>
        </div>

        <aside className="h1b-side" aria-label="Reading the hub">
          <p className="label">Reading the results</p>
          <ol className="h1b-tips">
            {TIPS.map((tip, i) => (
              <li key={tip.title} className="h1b-tip">
                <span className="h1b-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <strong>{tip.title}.</strong> {tip.body}
                </span>
              </li>
            ))}
          </ol>

          <div className="h1b-when">
            <Icon name="plane" />
            <p>
              <strong>Moving from OPT to H-1B?</strong> Cap-gap only covers a student whose
              employer filed an H-1B petition for them, so ask early.{' '}
              <a href={CAP_GAP_URL} target="_blank" rel="noopener noreferrer" className="h1b-cite">
                {CAP_GAP_CITATION}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        </aside>
      </div>

      <footer className="h1b-fine">
        <span>Past filings are not a promise to sponsor you. Ask the employer and your DSO.</span>
        <a href={HUB_ABOUT_URL} target="_blank" rel="noopener noreferrer">
          About the data
          <span className="sr-only"> on uscis.gov (opens in a new tab)</span>
        </a>
      </footer>
    </section>
  )
}

function StatusText({ status }: { status: Exclude<Status, { kind: 'idle' }> }) {
  switch (status.kind) {
    case 'empty':
      return <>Type an employer name first.</>
    case 'copied':
      return (
        <>
          Copied <b className="h1b-term">{status.term}</b>. Paste it into the hub search.
        </>
      )
    case 'typed':
      return (
        <>
          Hub opened. Type <b className="h1b-term">{status.term}</b> into its search.
        </>
      )
    case 'blocked':
      return (
        <>
          Your browser blocked the new tab. Use the hub link above and search{' '}
          <b className="h1b-term">{status.term}</b>.
        </>
      )
  }
}
