/**
 * <Countdown closes asOf opens? className? /> : a compact chip such as "Closes in 12 days",
 * "Closes tomorrow", "Closes today", "Closed 3 days ago" or "Opens in 5 days".
 *
 * Appears on the boarding pass (headline deadline) and on each rule card in Results. Counts from
 * the answer's as_of date (YYYY-MM-DD), so a recorded answer stays consistent; the title shows
 * the target date and "as of <date>", and screen readers hear the same through a hidden suffix.
 * Tone follows urgency (see countdownState.ts). Renders nothing when there is no usable date.
 * On mount the day square ticks once and the number settles; under reduced motion it is still.
 */
import { formatDate } from '../../lib/format'
import { countdown } from './countdownState'
import './countdown.css'

export interface CountdownProps {
  closes: string | null | undefined
  asOf: string
  opens?: string | null | undefined
  className?: string | undefined
}

export function Countdown({ closes, asOf, opens, className }: CountdownProps) {
  const state = countdown(closes, asOf, opens)
  if (!state) return null

  const when = state.phase === 'opens' ? 'Opens' : state.phase === 'closed' ? 'Closed' : 'Closes'
  const title = `${when} ${formatDate(state.target)}, as of ${formatDate(asOf)}`
  const number = Math.abs(state.days)
  const parts = state.label.split(String(number))
  const showNumber = number > 1 && parts.length === 2

  return (
    <span
      className={`cd tone-${state.tone} is-${state.phase}${className ? ` ${className}` : ''}`}
      title={title}
    >
      <span className="cd-square" aria-hidden="true" />
      {showNumber ? (
        <span className="cd-text">
          {parts[0]}
          <span className="cd-num mono">{number}</span>
          {parts[1]}
        </span>
      ) : (
        <span className="cd-text">{state.label}</span>
      )}
      <span className="sr-only">, as of {formatDate(asOf)}</span>
    </span>
  )
}
