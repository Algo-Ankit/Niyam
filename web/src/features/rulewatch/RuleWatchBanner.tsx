/**
 * RuleWatchBanner: a slim, dismissible strip under the top nav that appears only when Homeland
 * Security published a Rule or Proposed Rule on practical training (8 CFR 214) in the last 120
 * days. Shows the type, the title on one line, the publication date and a link to read it on
 * federalregister.gov. Closing it stores that document number in localStorage, so the strip
 * returns only for a newer document. Hidden while loading and whenever the API fails.
 * Placement: render once, directly after the site nav; it overlays the top of the page and does
 * not take layout height. No props.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

import { Icon } from '../../components/Icon'
import { formatDate, localToday } from '../../lib/format'
import { useRuleWatch } from './useRuleWatch'
import { bannerDoc, readDismissed, typeInfo, writeDismissed } from './watch'
import './rulewatch.css'

const EASE = [0.16, 1, 0.3, 1] as const

export function RuleWatchBanner() {
  const { status, docs } = useRuleWatch()
  const [dismissed, setDismissed] = useState(readDismissed)
  const doc = status === 'ready' ? bannerDoc(docs, localToday(), dismissed) : null

  const type = doc ? typeInfo(doc.type) : null

  function dismiss(documentNumber: string) {
    writeDismissed(documentNumber)
    setDismissed(documentNumber)
  }

  return (
    <AnimatePresence>
      {doc && type && (
        <motion.aside
          key={doc.documentNumber}
          className="rw-banner"
          aria-label="Rule change alert"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE, delay: 0.3 } }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: EASE } }}
        >
          <div className="rw-banner-inner">
            <span className="rw-banner-dot" aria-hidden="true" />
            <span className="label rw-banner-kicker">Rule watch</span>
            <span className={`rw-type is-${type.tone}`}>
              {type.short}
              {type.label.length > type.short.length && (
                <span className="rw-type-rest">{type.label.slice(type.short.length)}</span>
              )}
            </span>
            <span className="rw-banner-title" title={doc.title}>
              {doc.title}
            </span>
            <time className="rw-banner-date" dateTime={doc.publicationDate}>
              {formatDate(doc.publicationDate)}
            </time>
            <a className="rw-banner-link" href={doc.url} target="_blank" rel="noopener noreferrer">
              Read<span className="rw-banner-link-rest"> on federalregister.gov</span>
              <Icon name="external" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <button
              type="button"
              className="rw-banner-close"
              aria-label="Dismiss this rule alert"
              onClick={() => dismiss(doc.documentNumber)}
            >
              <Icon name="cross" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
