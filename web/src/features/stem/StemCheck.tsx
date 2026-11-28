/*
 * StemCheck: "Is my degree on the STEM list?" One search box (major name or CIP code such as
 * 11.0701) over the official DHS STEM Designated Degree Program List and the NCES CIP 2020
 * titles, with instant debounced results. Each result shows its code, title and series, and the
 * "On the DHS STEM list" badge only when the DHS list names that code.
 * Appears in: the Student toolkit tab "STEM degree check". The list loads with a dynamic import
 * the first time this component mounts (preloadStemData() can start it earlier).
 * Props: `onAsk` (optional) sends a question through the app's existing ask path; when given, a
 * follow up button appears once a match on the STEM list is showing. `busy` disables it.
 * Everything runs in the browser; nothing the student types is sent anywhere.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'

import { Icon } from '../../components/Icon'
import { formatDate } from '../../lib/format'
import { loadStemData, type CipEntry, type StemData } from './data'
import { searchCip } from './search'
import './stem.css'

const DEBOUNCE_MS = 120
const SHOW_MAX = 40
const SUGGESTIONS = ['Computer science', 'Data science', 'Economics', '11.0701']
const SITS_URL =
  'https://studyinthestates.dhs.gov/stem-opt-hub/additional-resources/eligible-cip-codes-for-the-stem-opt-extension'
const ASK_MESSAGE =
  'My degree is on the DHS STEM list. When can I apply for the 24-month STEM OPT extension?'

interface Props {
  onAsk?: (message: string) => void
  busy?: boolean
}

type Load = { state: 'loading' } | { state: 'ready'; data: StemData } | { state: 'error' }

function useStemData(attempt: number): Load {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  useEffect(() => {
    let live = true
    setLoad({ state: 'loading' })
    loadStemData().then(
      (data) => live && setLoad({ state: 'ready', data }),
      () => live && setLoad({ state: 'error' }),
    )
    return () => {
      live = false
    }
  }, [attempt])
  return load
}

function useDebounced(value: string, ms: number): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    if (value.trim() === '') {
      setSettled(value)
      return
    }
    const timer = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(timer)
  }, [value, ms])
  return settled
}

/** The machine readable strip under the card: the code being looked at, padded with fillers. */
function mrzLine(code: string): string {
  const body = `NIYAM<<STEM<<CIP<<${code ? code.replace('.', '<') : 'SEARCH'}`
  return body.padEnd(40, '<').slice(0, 40)
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="icon" aria-hidden="true" focusable="false">
      <path
        d="M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9zM10.4 10.4L13.5 13.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ResultRow({ entry, index }: { entry: CipEntry; index: number }) {
  return (
    <li className="stem-row" style={{ '--i': Math.min(index, 8) } as CSSProperties}>
      <span className="stem-row-code">{entry.code}</span>
      <div className="stem-row-main">
        <span className="stem-row-title">{entry.title}</span>
        {entry.family && <span className="stem-row-family">{entry.family}</span>}
        {entry.retired && (
          <span className="stem-row-note">Retired code in CIP 2020. Ask your DSO which code applies.</span>
        )}
      </div>
      {entry.onStemList ? (
        <span className="stem-badge">
          <Icon name="check" />
          On the DHS STEM list
        </span>
      ) : (
        <span className="stem-off">Not on the list</span>
      )}
    </li>
  )
}

export function StemCheck({ onAsk, busy = false }: Props) {
  const [attempt, setAttempt] = useState(0)
  const load = useStemData(attempt)
  const [query, setQuery] = useState('')
  const [stemOnly, setStemOnly] = useState(false)
  const settled = useDebounced(query, DEBOUNCE_MS)
  const inputRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  const data = load.state === 'ready' ? load.data : null
  const result = useMemo(
    () => (data ? searchCip(data.entries, settled, stemOnly) : null),
    [data, settled, stemOnly],
  )
  const withoutFilter = useMemo(
    () => (data && stemOnly && result && result.matches.length === 0 ? searchCip(data.entries, settled, false) : null),
    [data, stemOnly, result, settled],
  )

  const matches = result?.matches ?? []
  const shown = matches.slice(0, SHOW_MAX)
  const onListCount = matches.filter((entry) => entry.onStemList).length
  const searching = result !== null && result.kind !== 'empty'
  const topCode = shown[0]?.code ?? ''

  const hiddenCount = withoutFilter?.matches.length ?? 0
  const totalCount = matches.length || hiddenCount
  const status = !searching
    ? ''
    : totalCount === 0
      ? 'No matches.'
      : `${totalCount} ${totalCount === 1 ? 'match' : 'matches'}, ${onListCount} on the STEM list.`

  function pick(text: string) {
    setQuery(text)
    inputRef.current?.focus()
  }

  function clear() {
    setQuery('')
    inputRef.current?.focus()
  }

  return (
    <section className="stem" aria-labelledby={`${ids}-title`}>
      <div className="stem-card">
        <p className="stem-band" aria-hidden="true">
          <span className="stem-band-code">NIYAM / CIP</span>
          <span className="stem-band-title">STEM degree check</span>
        </p>

        <div className="stem-body">
          <div className="stem-head">
            <h3 id={`${ids}-title`}>Is my degree on the STEM list?</h3>
            <p className="stem-lede">Search by major or by the CIP code on your I-20.</p>
          </div>

          <form className="stem-form" role="search" onSubmit={(event) => event.preventDefault()}>
            <div className="field stem-field">
              <label className="field-label" htmlFor={`${ids}-q`}>
                Major or CIP code
              </label>
              <div className="stem-input-wrap">
                <SearchGlyph />
                <input
                  ref={inputRef}
                  id={`${ids}-q`}
                  className="input stem-input"
                  type="search"
                  inputMode="search"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Data science or 11.0701"
                  value={query}
                  maxLength={80}
                  aria-describedby={`${ids}-status`}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && query) {
                      event.preventDefault()
                      setQuery('')
                    }
                  }}
                />
                {query && (
                  <button type="button" className="stem-clear" onClick={clear} aria-label="Clear search">
                    <Icon name="cross" />
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              className="chip stem-filter"
              aria-pressed={stemOnly}
              onClick={() => setStemOnly((on) => !on)}
            >
              {stemOnly && <Icon name="check" />}
              STEM list only
            </button>
          </form>

          <p id={`${ids}-status`} className="stem-status" aria-live="polite">
            {status}
          </p>

          {load.state === 'loading' && (
            <p className="stem-state">
              <span className="loader" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Loading the official list
            </p>
          )}

          {load.state === 'error' && (
            <div className="stem-state stem-error" role="alert">
              <p>
                <Icon name="alert" />
                The list did not load. Check your connection.
              </p>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}

          {data && !searching && (
            <div className="stem-suggest">
              <span className="stem-suggest-label">Try</span>
              {SUGGESTIONS.map((text) => (
                <button key={text} type="button" className="chip" onClick={() => pick(text)}>
                  {text}
                </button>
              ))}
            </div>
          )}

          {data && searching && matches.length === 0 && (
            <div className="stem-state stem-empty">
              {hiddenCount > 0 ? (
                <>
                  <p>{hiddenCount === 1 ? 'The match is' : `All ${hiddenCount} matches are`} not on the STEM list.</p>
                  <button type="button" className="btn btn-secondary btn-small" onClick={() => setStemOnly(false)}>
                    Show {hiddenCount === 1 ? 'it' : 'them'}
                  </button>
                </>
              ) : result?.kind === 'code' ? (
                <p>
                  No CIP 2020 code starts with <span className="mono">{result.code}</span>. Codes changed in 2020;{' '}
                  <a href={data.meta.cipUrl} target="_blank" rel="noreferrer">
                    look yours up on NCES
                  </a>
                  .
                </p>
              ) : (
                <p>No program matches. Try one word, or the CIP code from your I-20.</p>
              )}
            </div>
          )}

          {shown.length > 0 && (
            <ul className="stem-list" aria-label="Matching programs">
              {shown.map((entry, index) => (
                <ResultRow key={entry.code} entry={entry} index={index} />
              ))}
            </ul>
          )}

          {matches.length > SHOW_MAX && (
            <p className="stem-more">
              Showing {SHOW_MAX} of {matches.length}. Add a word to narrow it.
            </p>
          )}

          {onAsk && onListCount > 0 && (
            <button type="button" className="btn btn-secondary btn-small stem-ask" disabled={busy} onClick={() => onAsk(ASK_MESSAGE)}>
              Ask about the STEM extension
              <Icon name="forward" />
            </button>
          )}

          <div className="stem-note">
            <Icon name="document" />
            <p>
              The CIP code on your I-20 is what counts. Your DSO confirms eligibility.
            </p>
          </div>

          {data && (
            <p className="stem-source">
              <a href={data.meta.stemUrl} target="_blank" rel="noreferrer">
                DHS STEM list, {formatDate(data.meta.stemEdition)}
                <Icon name="external" />
              </a>
              <a href={SITS_URL} target="_blank" rel="noreferrer">
                Study in the States
                <Icon name="external" />
              </a>
              <a href={data.meta.cipUrl} target="_blank" rel="noreferrer">
                NCES CIP {data.meta.cipEdition}
                <Icon name="external" />
              </a>
            </p>
          )}
        </div>

        <p className="stem-mrz" aria-hidden="true">
          {mrzLine(searching ? topCode : '')}
        </p>
        <p className="stem-fine">Niyam tool. Not an official document. Not legal advice.</p>
      </div>
    </section>
  )
}
