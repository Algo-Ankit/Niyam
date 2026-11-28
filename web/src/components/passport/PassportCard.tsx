/**
 * PassportCard: the "Niyam student work record", the shell of the hero question card. A landscape
 * paper card in the passport visual language (docs/DESIGN_SYSTEM.md): a top band with NIYAM and
 * the F-1 / OPT code over a hairline, a photo slot holding the Niyam mark on a sky tile (never a
 * person), mono labelled fields, an action or scan slot, a two line machine readable style strip
 * and the line "Niyam work record. Not an official document." It imitates no real document: no
 * seals, flags, government names, document numbers or security features.
 * Story beat: 1 (Hook). The same card is scanned in place after the first question is sent.
 *
 * Props: `state` drives the scan look (data-scan); `band` sits in the top band under the codes
 * (the topic tabs); `children` are the fields; `slot` is the bottom cell (actions or the scan
 * row), rendered with id="passport-scan" so App can glide to it; `stamps` are round stamps laid
 * over the photo corner; `mrz` is the two strip lines; `askedOn` is the formatted ask date.
 */
import { useRef, type ReactNode } from 'react'

import { Mark } from '../Icon'
import { Guilloche } from './Guilloche'
import type { ScanState } from './scan'
import { useOffscreenPause } from './useOffscreenPause'

interface Props {
  state: ScanState
  band?: ReactNode
  children: ReactNode
  slot: ReactNode
  stamps?: ReactNode
  mrz: [string, string]
  askedOn: string
}

export function PassportCard({ state, band, children, slot, stamps, mrz, askedOn }: Props) {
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
        <div className="pp-band-line">
          <span className="pp-code">NIYAM</span>
          <span className="pp-band-title">Student work record</span>
          <span className="pp-code">F-1 / OPT</span>
        </div>
        {band}
      </div>

      <div className="pp-body">
        <div className="pp-photo">
          <span className="pp-photo-tile" aria-hidden="true">
            <Mark size={34} />
          </span>
          <span className="pp-asked">
            <span className="pp-label">Asked on</span>
            <span className="pp-value">{askedOn}</span>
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
