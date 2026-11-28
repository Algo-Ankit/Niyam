import { AnimatePresence, motion } from 'motion/react'

import { shortCitation } from '../lib/format'
import type { Provision } from '../lib/types'
import { Icon } from './Icon'

interface Props {
  provisions: Provision[]
  open: string | null
  onToggle: (citation: string) => void
  idFor: (citation: string) => string
}

/**
 * The regulation paragraphs the answer was allowed to use, quoted in full. A paragraph opens with
 * a fade and a short slide rather than a height animation, so expanding never relayouts per frame.
 */
export function Sources({ provisions, open, onToggle, idFor }: Props) {
  return (
    <div className="card sources">
      <div className="sources-head">
        <h3 className="card-title">Sources from 8 CFR 214.2(f)</h3>
        <p className="muted small">The only text the explanation was allowed to use.</p>
      </div>
      <ul>
        {provisions.map((p) => {
          const expanded = open === p.citation
          return (
            <li key={p.citation} id={idFor(p.citation)} className={expanded ? 'open' : ''}>
              <button
                className="source-head"
                aria-expanded={expanded}
                onClick={() => onToggle(p.citation)}
              >
                <span className="source-cite mono">{shortCitation(p.citation)}</span>
                <span className="source-heading">{p.headings.at(-1) ?? ''}</span>
                <Icon name="chevron" className="icon chev" />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.blockquote
                    className="source-body"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <p>{p.body}</p>
                  </motion.blockquote>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
