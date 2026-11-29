/**
 * CaseStatusCard: "Check my OPT case status", drawn as a visa style page of the Niyam work record.
 * Appears in the Student toolkit, "Case status" tab. No props.
 *
 * The official USCIS Case Status API needs a server side secret, so this card never calls it. The
 * student types a receipt number; the one primary action copies it to the clipboard and opens the
 * official USCIS Case Status Online page in a new tab, where they paste it. The receipt number
 * lives only in component state: it is never stored, logged, put in a URL or sent anywhere.
 */
import { useId, useRef, useState, type FormEvent } from 'react'

import { Icon, Mark } from '../../components/Icon'
import { Stamp } from '../../components/passport/Stamp'
import {
  RECEIPT_LENGTH,
  USCIS_CASE_STATUS_URL,
  USCIS_HOW_TO_URL,
  USCIS_PROCESSING_TIMES_URL,
  checkReceipt,
  mrzLines,
} from './receipt'
import { SkySlot } from './SkySlot'
import './casestatus.css'

type Outcome =
  | { kind: 'idle' }
  | { kind: 'done'; copied: boolean; opened: boolean; receipt: string }

export function CaseStatusCard() {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [raw, setRaw] = useState('')
  const [touched, setTouched] = useState(false)
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'idle' })

  const check = checkReceipt(raw, touched)
  const invalid = check.state === 'invalid'
  const [mrz1, mrz2] = mrzLines(raw)

  const hint =
    check.state === 'invalid'
      ? check.message
      : check.state === 'valid'
        ? 'Looks right.'
        : check.state === 'partial'
          ? `${check.count} of ${RECEIPT_LENGTH}`
          : '3 letters, then 10 digits.'

  function onChange(value: string) {
    setRaw(value)
    setTouched(false)
    if (outcome.kind !== 'idle') setOutcome({ kind: 'idle' })
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const final = checkReceipt(raw, true)
    if (final.state !== 'valid') {
      setTouched(true)
      inputRef.current?.focus()
      return
    }
    const receipt = final.receipt
    setRaw(receipt)

    // Start the copy while this page still has focus, then open the tab inside the same click so
    // popup blockers allow it. window.open returns null when the tab was blocked.
    const copy = navigator.clipboard?.writeText(receipt)
    const tab = window.open(USCIS_CASE_STATUS_URL, '_blank')
    if (tab) tab.opener = null
    const opened = tab !== null

    if (!copy) {
      setOutcome({ kind: 'done', copied: false, opened, receipt })
      return
    }
    copy.then(
      () => setOutcome({ kind: 'done', copied: true, opened, receipt }),
      () => setOutcome({ kind: 'done', copied: false, opened, receipt }),
    )
  }

  function clear() {
    setRaw('')
    setTouched(false)
    setOutcome({ kind: 'idle' })
    inputRef.current?.focus()
  }

  return (
    <section className="cs" aria-labelledby={`${id}-title`}>
      <div className="cs-visa">
        <header className="cs-band">
          <span className="cs-code">NIYAM</span>
          <span className="cs-band-title">Case status check</span>
          <span className="cs-band-tag">F-1 / OPT</span>
        </header>

        <div className="cs-body">
          <SkySlot>
            <Mark size={28} />
          </SkySlot>

          <div className="cs-main">
            <div className="cs-head">
              <h3 id={`${id}-title`}>Check your OPT case</h3>
              <p className="cs-lede">Copy your receipt number, then paste it on the USCIS page.</p>
            </div>

            <form className="cs-form" onSubmit={onSubmit} noValidate>
              <div className="field">
                <label className="field-label" htmlFor={`${id}-receipt`}>
                  Receipt number
                </label>
                <div className="cs-input-wrap">
                  <input
                    ref={inputRef}
                    id={`${id}-receipt`}
                    className="input cs-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={24}
                    placeholder="IOE0912345678"
                    value={raw}
                    aria-invalid={invalid || undefined}
                    aria-describedby={`${id}-hint`}
                    onChange={(e) => onChange(e.target.value)}
                    onBlur={() => {
                      if (raw.trim() !== '') setTouched(true)
                    }}
                  />
                  {raw !== '' && (
                    <button type="button" className="cs-clear" onClick={clear} aria-label="Clear receipt number">
                      <Icon name="cross" />
                    </button>
                  )}
                </div>
                <p id={`${id}-hint`} className={`cs-hint is-${check.state}`}>
                  {invalid && <Icon name="alert" />}
                  {check.state === 'valid' && <Icon name="check" />}
                  <span>{hint}</span>
                </p>
              </div>

              <button type="submit" className="btn btn-primary cs-go">
                Open USCIS case status
                <Icon name="external" />
              </button>
            </form>

            <div className="cs-result" aria-live="polite">
              {outcome.kind === 'done' && <ResultLine outcome={outcome} />}
            </div>
          </div>
        </div>

        {outcome.kind === 'done' && outcome.copied && (
          <Stamp word="COPIED" top="Niyam" sub="Paste" rotate={-10} className="cs-stamp" />
        )}

        <div className="cs-mrz" aria-hidden="true">
          <span>{mrz1}</span>
          <span>{mrz2}</span>
        </div>
        <p className="cs-fine">Niyam work record. Not an official document.</p>
      </div>

      <ul className="cs-notes">
        <li>
          <Icon name="document" />
          <span>
            Find it on your Form I-797C receipt notice. Leave out dashes.{' '}
            <a href={USCIS_HOW_TO_URL} target="_blank" rel="noopener noreferrer">
              USCIS help
            </a>
          </span>
        </li>
        <li>
          <Icon name="clock" />
          <span>
            USCIS shows your latest case action and any next step.{' '}
            <a href={USCIS_PROCESSING_TIMES_URL} target="_blank" rel="noopener noreferrer">
              Processing times
            </a>
          </span>
        </li>
        <li>
          <Icon name="check" />
          <span>Your number stays on this device. Niyam never saves or sends it.</span>
        </li>
      </ul>
    </section>
  )
}

function ResultLine({ outcome }: { outcome: Extract<Outcome, { kind: 'done' }> }) {
  const { copied, opened, receipt } = outcome
  if (!opened) {
    return (
      <p className="cs-msg is-warn">
        <Icon name="alert" />
        <span>
          {copied ? 'Copied. ' : ''}Your browser blocked the new tab.{' '}
          <a href={USCIS_CASE_STATUS_URL} target="_blank" rel="noopener noreferrer">
            Open USCIS case status
          </a>
        </span>
      </p>
    )
  }
  if (!copied) {
    return (
      <p className="cs-msg is-warn">
        <Icon name="alert" />
        <span>
          USCIS is open in a new tab. Copy did not work, so type <span className="mono">{receipt}</span> there.
        </span>
      </p>
    )
  }
  return (
    <p className="cs-msg is-ok">
      <Icon name="check" />
      <span>
        Copied <span className="mono">{receipt}</span>. Paste it on the USCIS tab.
      </span>
    </p>
  )
}
