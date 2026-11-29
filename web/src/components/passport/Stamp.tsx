/**
 * Stamp: a round ink stamp on the Niyam work record, slightly rotated, that lands with a quick
 * press (scale 1.15 to 1 in 160 ms) the moment it mounts. Decorative: the state it shows is
 * announced in words by the card's live region.
 * Story beat: 1 (Hook), the in place scan.
 * Props: `word` is the large center word (DEADLINE, CHECKED, STOPPED); `top` and `sub` are the
 * small lines above and below it; `tone` picks cobalt or alert red; `rotate` is in degrees;
 * `className` positions it.
 */
import type { CSSProperties } from 'react'

interface Props {
  word: string
  top: string
  sub: string
  tone?: 'blue' | 'alert'
  rotate?: number
  className?: string
}

export function Stamp({ word, top, sub, tone = 'blue', rotate = -8, className = '' }: Props) {
  return (
    <span
      className={`pp-stamp tone-${tone} ${className}`}
      style={{ '--rot': `${rotate}deg` } as CSSProperties}
      aria-hidden="true"
    >
      <span className="pp-stamp-top">{top}</span>
      <strong className="pp-stamp-word">{word}</strong>
      <span className="pp-stamp-sub">{sub}</span>
    </span>
  )
}
