/**
 * RuleWatchPanel: the "Rule watch" tab of the Student toolkit. Lists the five newest Homeland
 * Security documents in the Federal Register that touch 8 CFR 214 and mention practical training,
 * each with a type badge, publication date, comment or effective date when the record has one,
 * and a link to the document. Recent rules and proposed rules (120 days) carry a "New" tag.
 * States: loading (skeleton rows), ready, empty, and an error state with a retry and a direct
 * link to the Federal Register search. No props; data comes from useRuleWatch.
 */
import { motion } from 'motion/react'
import { useId } from 'react'

import { Icon } from '../../components/Icon'
import { formatDate, localToday } from '../../lib/format'
import { LIST_SIZE, SEARCH_URL } from './federalRegister'
import { useRuleWatch } from './useRuleWatch'
import { detailLine, isRecentChange, typeInfo } from './watch'
import './rulewatch.css'

const EASE = [0.16, 1, 0.3, 1] as const

function SearchLink({ children }: { children: string }) {
  return (
    <a className="rw-search" href={SEARCH_URL} target="_blank" rel="noopener noreferrer">
      {children}
      <Icon name="external" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

export function RuleWatchPanel() {
  const { status, docs, retry } = useRuleWatch()
  const headingId = useId()
  const today = localToday()

  return (
    <section className="rw-panel" aria-labelledby={headingId} aria-busy={status === 'loading'}>
      <header className="rw-head">
        <p className="label">Rule watch</p>
        <h3 id={headingId}>Rule changes to watch</h3>
        <p className="rw-lede">
          The latest Homeland Security rules and proposals on practical training, from the Federal
          Register.
        </p>
      </header>

      {status === 'loading' && (
        <>
          <p className="sr-only">Loading the latest documents.</p>
          <ul className="rw-list" aria-hidden="true">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="rw-row rw-skeleton">
                <span className="rw-bone rw-bone-meta" />
                <span className="rw-bone rw-bone-title" />
                <span className="rw-bone rw-bone-short" />
              </li>
            ))}
          </ul>
        </>
      )}

      {status === 'error' && (
        <div className="rw-state" role="status">
          <span className="rw-state-icon" aria-hidden="true">
            <Icon name="alert" />
          </span>
          <div>
            <p className="rw-state-title">Could not reach the Federal Register</p>
            <p className="rw-state-body">You can search it directly, or try again in a moment.</p>
            <div className="rw-state-actions">
              <button type="button" className="btn btn-secondary btn-small" onClick={retry}>
                Try again
              </button>
              <SearchLink>Search federalregister.gov</SearchLink>
            </div>
          </div>
        </div>
      )}

      {status === 'ready' && docs.length === 0 && (
        <div className="rw-state">
          <span className="rw-state-icon is-quiet" aria-hidden="true">
            <Icon name="document" />
          </span>
          <div>
            <p className="rw-state-title">No matching documents right now</p>
            <p className="rw-state-body">
              <SearchLink>Search federalregister.gov</SearchLink>
            </p>
          </div>
        </div>
      )}

      {status === 'ready' && docs.length > 0 && (
        <ol className="rw-list">
          {docs.slice(0, LIST_SIZE).map((doc, i) => {
            const type = typeInfo(doc.type)
            const detail = detailLine(doc, today)
            return (
              <motion.li
                key={doc.documentNumber}
                className="rw-row"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: EASE, delay: i * 0.04 }}
              >
                <div className="rw-meta">
                  <span className={`rw-type is-${type.tone}`}>{type.label}</span>
                  {isRecentChange(doc, today) && <span className="rw-new">New</span>}
                  <time className="rw-date" dateTime={doc.publicationDate}>
                    {formatDate(doc.publicationDate)}
                  </time>
                </div>
                <a className="rw-title" href={doc.url} target="_blank" rel="noopener noreferrer">
                  {doc.title}
                  <Icon name="external" className="icon rw-title-icon" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                {detail && <p className="rw-detail">{detail}</p>}
              </motion.li>
            )
          })}
        </ol>
      )}

      <footer className="rw-foot">
        <p>A proposed rule is not in effect. Ask your DSO how any change affects you.</p>
        {status !== 'error' && <SearchLink>See all on federalregister.gov</SearchLink>}
      </footer>
    </section>
  )
}
