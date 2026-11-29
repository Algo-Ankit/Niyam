/**
 * Sources: the regulation paragraphs the answer was allowed to use, quoted in full and numbered
 * to match the footnote markers in the explanation. A paragraph opens with a fade and a short
 * slide rather than a height animation, so expanding never relayouts per frame.
 * Story beat: none (answer flow). Props: `provisions` from the reply, `order` (citations in
 * footnote order, from footnoteOrder), `open` (the expanded citation or null), `onToggle`, and
 * `idFor` (the DOM id for a citation, which footnotes scroll to).
 */
import { AnimatePresence, motion } from 'motion/react'

import { shortCitation } from '../lib/format'
import type { Provision } from '../lib/types'
import { Icon } from './Icon'

interface Props {
  provisions: Provision[]
  order: string[]
  open: string | null
  onToggle: (citation: string) => void
  idFor: (citation: string) => string
}

export function Sources({ provisions, order, open, onToggle, idFor }: Props) {
  const byCitation = new Map(provisions.map((p) => [p.citation, p]))
  const numbered = order.flatMap((citation) => byCitation.get(citation) ?? [])

  return (
    <div className="card sources">
      <div className="sources-head">
        <h3 className="card-title">Sources from 8 CFR 214.2(f)</h3>
        <p className="muted small">The only text the explanation was allowed to use.</p>
      </div>
      <ol>
        {numbered.map((p, i) => {
          const expanded = open === p.citation
          return (
            <li key={p.citation} id={idFor(p.citation)} className={expanded ? 'open' : ''}>
              <button
                type="button"
                className="source-head"
                aria-expanded={expanded}
                onClick={() => onToggle(p.citation)}
              >
                <span className="source-num mono" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="sr-only">Source {i + 1}:</span>
                <span className="source-text">
                  <span className="source-cite mono">{shortCitation(p.citation)}</span>
                  <span className="source-heading">{p.headings.at(-1) ?? ''}</span>
                </span>
                <Icon name="chevron" className="icon chev" />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.blockquote
                    className="source-body"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <p>{p.body}</p>
                  </motion.blockquote>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
