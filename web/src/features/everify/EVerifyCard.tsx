/**
 * EVerifyCard: the E-Verify employer check for STEM OPT, drawn as a visa style work record card
 * (sky photo band, guilloche paper, mono fields, a machine readable strip).
 * Where it appears: Student toolkit, "Employer checks" tab (second card), and beside the STEM OPT
 * checklists.
 * One job: send the student to the official E-Verify Employer Search. An optional employer name
 * is copied to the clipboard first, because the official search cannot be prefilled by URL.
 * Props: `className` (optional) is appended to the root for placement. No data contract: the
 * card makes no network calls and keeps the typed name in memory only.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../../components/Icon'
import { I765_URL, I983_URL, REG_CITATION, REG_URL, SEARCH_HOST, SEARCH_URL, SITS_URL } from './links'
import { copyText } from './clipboard'
import './everify.css'

type Status =
  | { kind: 'idle' }
  | { kind: 'opened'; copied: 'yes' | 'no' | 'none'; name: string }
  | { kind: 'blocked'; copied: 'yes' | 'no' | 'none'; name: string }

const MRZ = ['NIYAM<<EMPLOYER<CHECK<<STEM<OPT<<<<<<<<<', 'EVERIFY<<COMPANY<ID<<I765<<EIN<<I983<<<<'] as const

export function EVerifyCard({ className = '' }: { className?: string }) {
  const titleId = useId()
  const inputId = useId()
  const hintId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const value = name.trim()
    let copied: 'yes' | 'no' | 'none' = 'none'
    if (value) {
      setBusy(true)
      copied = (await copyText(value)) ? 'yes' : 'no'
      if (!mounted.current) return
      setBusy(false)
      // When the clipboard is unavailable, select the name so one keystroke copies it.
      if (copied === 'no') inputRef.current?.select()
    }
    const tab = window.open(SEARCH_URL, '_blank')
    if (tab) tab.opener = null
    setStatus({ kind: tab ? 'opened' : 'blocked', copied, name: value })
  }

  return (
    <section className={`ev ${className}`.trim()} aria-labelledby={titleId}>
      <div className="ev-band">
        <img
          className="ev-sky"
          src="/images/story/sky-clouds.jpg"
          width={1024}
          height={680}
          loading="lazy"
          decoding="async"
          alt=""
        />
        <p className="ev-band-line" aria-hidden="true">
          <span className="ev-code">Employer check</span>
          <span className="ev-band-tag">STEM OPT</span>
        </p>
      </div>

      <div className="ev-body">
        <div className="ev-photo" aria-hidden="true">
          <img
            className="ev-photo-img"
            src="/images/story/sky-clouds.jpg"
            width={1024}
            height={680}
            loading="lazy"
            decoding="async"
            alt=""
          />
          <span className="ev-photo-icon">
            <Icon name="plane" />
          </span>
        </div>

        <div className="ev-main">
          <h3 id={titleId} className="ev-title">
            Is your employer in E-Verify?
          </h3>
          <p className="ev-lede">
            STEM OPT needs an employer enrolled in <span className="ev-nb">E-Verify</span>. Check before you file.
          </p>

          <dl className="ev-fields">
            <div className="ev-field">
              <dt className="ev-label">Rule</dt>
              <dd className="ev-value">
                <a className="ev-cite" href={REG_URL} target="_blank" rel="noopener noreferrer">
                  {REG_CITATION.replace(/^8 CFR /, '')}
                  <Icon name="external" />
                  <span className="sr-only"> (8 CFR, opens in a new tab)</span>
                </a>
                <a className="ev-link" href={SITS_URL} target="_blank" rel="noopener noreferrer">
                  DHS guide
                  <span className="sr-only"> (Study in the States, opens in a new tab)</span>
                </a>
              </dd>
            </div>
            <div className="ev-field">
              <dt className="ev-label">
                <a className="ev-label-link" href={I765_URL} target="_blank" rel="noopener noreferrer">
                  Form I-765
                  <span className="sr-only"> (uscis.gov, opens in a new tab)</span>
                </a>
              </dt>
              <dd className="ev-value">Name as listed in E-Verify, plus its company ID</dd>
            </div>
            <div className="ev-field">
              <dt className="ev-label">
                <a className="ev-label-link" href={I983_URL} target="_blank" rel="noopener noreferrer">
                  Form I-983
                  <span className="sr-only"> (PDF on ice.gov, opens in a new tab)</span>
                </a>
              </dt>
              <dd className="ev-value">Employer EIN</dd>
            </div>
          </dl>

          <form className="ev-form" onSubmit={onSubmit} noValidate>
            <div className="field ev-input-field">
              <label className="field-label" htmlFor={inputId}>
                Employer name <span className="ev-opt">(optional)</span>
              </label>
              <input
                ref={inputRef}
                id={inputId}
                className="input ev-input"
                type="text"
                name="employer"
                autoComplete="organization"
                spellCheck={false}
                placeholder="We copy it for you"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-describedby={hintId}
              />
            </div>
            <button type="submit" className="btn btn-primary ev-submit" aria-busy={busy || undefined}>
              Search E-Verify employers
              <Icon name="external" />
              <span className="sr-only"> (opens {SEARCH_HOST} in a new tab)</span>
            </button>
          </form>

          <p id={hintId} className="ev-hint">
            The search shows the name used at enrollment and can lag. Not listed? Ask HR for the{' '}
            <span className="ev-nb">E-Verify</span> company ID.
          </p>

          <p className="ev-status" role="status" aria-live="polite">
            {status.kind !== 'idle' && <StatusLine status={status} />}
          </p>
        </div>
      </div>

      <p className="ev-mrz" aria-hidden="true">
        <span>{MRZ[0]}</span>
        <span>{MRZ[1]}</span>
      </p>
      <p className="ev-fine">Niyam work record. Not an official document.</p>
    </section>
  )
}

function StatusLine({ status }: { status: Exclude<Status, { kind: 'idle' }> }) {
  const copyNote =
    status.copied === 'yes'
      ? `Copied "${status.name}". Paste it into the search.`
      : status.copied === 'no'
        ? 'Search opened. Copy the name above and paste it there.'
        : ''

  if (status.kind === 'blocked') {
    return (
      <span className="ev-status-line" key={`b-${status.copied}-${status.name}`}>
        <Icon name="alert" />
        <span>
          Your browser blocked the new tab.{' '}
          <a href={SEARCH_URL} target="_blank" rel="noopener noreferrer">
            Open {SEARCH_HOST}
          </a>
          {copyNote && ` ${copyNote}`}
        </span>
      </span>
    )
  }

  return (
    <span className="ev-status-line" key={`o-${status.copied}-${status.name}`}>
      <Icon name="check" />
      <span>{copyNote || `Opened ${SEARCH_HOST} in a new tab.`}</span>
    </span>
  )
}
