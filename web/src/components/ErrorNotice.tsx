/**
 * ErrorNotice: why an answer failed (overloaded model, rate limit, invalid input, network,
 * internal error), a live countdown while the question limit holds, and a retry when retrying can
 * help. Story beat: none (answer flow). Props: `error`, `secondsLeft` until the limit lifts (0
 * when there is no wait), `onRetry` (null hides the button).
 */
import { motion } from 'motion/react'

import { formatCountdown } from '../lib/format'
import type { AskError } from '../lib/types'
import { Icon } from './Icon'

const TITLES: Record<AskError['kind'], string> = {
  busy: 'The model is overloaded right now',
  limited: 'Question limit reached',
  invalid: 'Check your question',
  network: 'Connection problem',
  internal: 'Something went wrong',
}

interface Props {
  error: AskError
  secondsLeft: number // until the limit lifts; 0 when there is no wait
  onRetry: (() => void) | null
}

export function ErrorNotice({ error, secondsLeft, onRetry }: Props) {
  const waiting = error.kind === 'limited' && secondsLeft > 0
  return (
    <motion.div
      className="card notice bad"
      role="alert"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <h3>
        <span className="notice-icon">
          <Icon name="alert" />
        </span>
        {TITLES[error.kind]}
      </h3>
      <div className="notice-body">
        <p>{error.message}</p>
        {waiting && (
          <p className="countdown" aria-live="off">
            You can ask again in <strong className="mono">{formatCountdown(secondsLeft)}</strong>
          </p>
        )}
        {error.kind === 'limited' && !waiting && <p className="muted">You can ask again now.</p>}
        {error.kind === 'busy' && (
          <p className="muted">
            This demo runs on a free model quota, which is sometimes overloaded. Trying again in a
            minute usually works, and "Watch a recorded answer" always works.
          </p>
        )}
      </div>
      {onRetry && (
        <button type="button" className="btn btn-primary btn-small retry" onClick={onRetry}>
          Try again
        </button>
      )}
    </motion.div>
  )
}
