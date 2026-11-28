/**
 * PassportCard: the "Niyam student work record", the shell of the hero question card. Its layout
 * borrows the shape of a travel visa foil, as inspiration only: a colored header band over a sky
 * photo, a toolbar row, a photo slot on the left holding the Niyam mark (never a person), a two
 * column grid of mono labelled fields on the right, a faint guilloche, a small pale ghost of the
 * mark under the photo, a two line machine readable style strip built from what the student typed, and the line
 * "Niyam work record. Not an official document." It imitates no real document: no seals, eagles,
 * flags, government or document names, control or document numbers, or security features.
 * Story beat: 1 (Hook). The same card is scanned in place after the first question is sent.
 *
 * Props: `state` drives the scan look (data-scan); `toolbar` sits in the row under the band (the
 * Guided or Free text toggle); `children` are the fields; `slot` is the bottom cell (actions or
 * the scan row), rendered with id="passport-scan" so App can glide to it; `stamps` are round
 * stamps laid over the photo corner; `mrz` is the two strip lines; `askedOn` is the formatted ask
 * date, shown at the end of the toolbar row.
 */
import { useRef, type ReactNode } from 'react'

import { Icon, Mark } from '../Icon'
import { Guilloche } from './Guilloche'
import type { ScanState } from './scan'
import { useOffscreenPause } from './useOffscreenPause'

interface Props {
  state: ScanState
  toolbar?: ReactNode
  children: ReactNode
  slot: ReactNode
  stamps?: ReactNode
  mrz: [string, string]
  askedOn: string
}

export function PassportCard({ state, toolbar, children, slot, stamps, mrz, askedOn }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useOffscreenPause(ref)

  return (
    <div ref={ref} className="pp-card" data-scan={state}>
      {/* Paper and scan light live in clipped layers, so the card itself never clips its content. */}
      <span className="pp-paper" aria-hidden="true">
        <Guilloche />
      </span>
      <span className="pp-scanbox" aria-hidden="true">
        <span className="pp-scanlight" />
      </span>

      <div className="pp-band">
        <span className="pp-code">NIYAM</span>
        <span className="pp-band-title">Student work record</span>
        <span className="pp-code pp-band-end">
          <Icon name="plane" />
          F-1 / OPT
        </span>
      </div>

      <div className="pp-bar">
        {toolbar}
        <span className="pp-asked">
          <span className="pp-label">Asked on</span>
          <span className="pp-value">{askedOn}</span>
        </span>
      </div>

      <div className="pp-body">
        <div className="pp-photo" aria-hidden="true">
          <span className="pp-photo-tile">
            <span className="pp-photo-mark">
              <Mark size={30} />
            </span>
          </span>
          <span className="pp-ghost">
            <Mark size={40} />
          </span>
        </div>
        <div className="pp-main">{children}</div>
        <div className="pp-stamps">{stamps}</div>
      </div>

      <div className="pp-slot" id="passport-scan">
        {slot}
      </div>

      <div className="pp-mrz" aria-hidden="true">
        <span>{mrz[0]}</span>
        <span>{mrz[1]}</span>
      </div>
      <p className="pp-fine">Niyam work record. Not an official document.</p>
    </div>
  )
}
