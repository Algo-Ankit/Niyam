/**
 * Pipeline: the six real pipeline stages for follow-up questions and the recorded answer, drawn
 * as a compact scan strip that matches the hero work record card: a navy header band over a sky
 * photo with the NIYAM code, the title and the elapsed readout, then a guilloche paper body where
 * the stage stamps land on a dotted route as the server reports each stage finished. The first
 * question is scanned on the hero card instead (see AskForm).
 * Story beat: the answer flow under the hero.
 * Props: `times` (server stage timings, ms), `running`, `startedAt` (performance.now() at start,
 * while running), `failed`.
 */
import { useRef } from 'react'

import type { StageTimes } from '../lib/types'
import { Guilloche } from './passport/Guilloche'
import { StageStamps, currentStageNote } from './passport/StageStamps'
import { useElapsed } from './passport/useElapsed'
import { useOffscreenPause } from './passport/useOffscreenPause'

const SLOW_AFTER_MS = 15_000 // D74
const DEADLINE_S = 50 // the server's ask deadline, ASK_DEADLINE_SECONDS (D71)

interface Props {
  times: StageTimes
  running: boolean
  startedAt: number | null
  failed: boolean
}

export function Pipeline({ times, running, startedAt, failed }: Props) {
  const ref = useRef<HTMLElement>(null)
  useOffscreenPause(ref)
  const elapsed = useElapsed(running ? startedAt : null)
  const slow = running && elapsed >= SLOW_AFTER_MS
  const note = currentStageNote(times, running)

  return (
    <section ref={ref} className="pipeline" aria-labelledby="pipeline-title">
      <div className="pipeline-band">
        <span className="pipeline-code" aria-hidden="true">
          NIYAM
        </span>
        <h2 id="pipeline-title">How this answer is being made</h2>
        <span className={`elapsed${running ? ' live' : ''}${failed ? ' failed' : ''}`} aria-live="off">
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
      <div className="pipeline-body">
        <Guilloche />
        <StageStamps times={times} running={running} failed={failed} />
        {slow ? (
          <p className="slow-note" role="status">
            The model is slow right now. Still working; it stops at {DEADLINE_S} s.
          </p>
        ) : (
          note && <p className="pipeline-note">{note}</p>
        )}
      </div>
    </section>
  )
}
