import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { STAGE_INFO, formatMs } from '../lib/format'
import { STAGES, type StageTimes } from '../lib/types'
import { Icon } from './Icon'

const SLOW_AFTER_MS = 15_000 // D74
const DEADLINE_S = 50 // the server's ask deadline, ASK_DEADLINE_SECONDS (D71)

interface Props {
  times: StageTimes
  running: boolean
  startedAt: number | null
  failed: boolean
}

/**
 * The six real pipeline stages, lighting up as the server reports each one finished.
 * AI stages are drawn outlined and code stages filled, the same visual rule as the How it works
 * beat, so the live tracker and the story teach one idea.
 */
export function Pipeline({ times, running, startedAt, failed }: Props) {
  const elapsed = useElapsed(running ? startedAt : null)
  const doneCount = STAGES.filter((s) => times[s] !== undefined).length
  const current = running ? STAGES[doneCount] : undefined
  const slow = running && elapsed >= SLOW_AFTER_MS

  return (
    <section className="pipeline card" aria-labelledby="pipeline-title">
      <div className="pipeline-head">
        <h2 id="pipeline-title">How this answer is being made</h2>
        <span className={`elapsed mono${running ? ' live' : ''}${failed ? ' failed' : ''}`} aria-live="off">
          {running ? (
            <>
              <span className="loader" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {`${(elapsed / 1000).toFixed(1)} s`}
            </>
          ) : failed ? (
            'Stopped'
          ) : (
            'Done'
          )}
        </span>
      </div>
      {slow && (
        <p className="slow-note" role="status">
          The model is slow right now. Still working; it stops at {DEADLINE_S} s.
        </p>
      )}
      <div className="track" aria-hidden="true">
        <motion.div
          className={`track-fill${failed ? ' failed' : ''}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: doneCount / STAGES.length }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>
      <ol className="stages">
        {STAGES.map((stage, i) => {
          const info = STAGE_INFO[stage]
          const ms = times[stage]
          const state = ms !== undefined ? 'done' : stage === current ? 'active' : 'idle'
          return (
            <li key={stage} className={`stage ${state} who-${info.who.toLowerCase()}`}>
              <div className="node" aria-hidden="true">
                {state === 'done' ? <Icon name="check" /> : <span className="mono">{i + 1}</span>}
              </div>
              <div className="stage-text">
                <div className="stage-label">
                  {info.label} <span className="who label">{info.who}</span>
                </div>
                <div className="stage-note">{info.note}</div>
                <div className="stage-ms mono">{ms !== undefined ? formatMs(ms) : ' '}</div>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        {current ? `${STAGE_INFO[current].label} in progress` : ''}
      </p>
    </section>
  )
}

function useElapsed(startedAt: number | null): number {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => setNow(performance.now()), 100)
    return () => clearInterval(timer)
  }, [startedAt])
  return startedAt === null ? 0 : Math.max(0, now - startedAt)
}
