/**
 * StageStamps: the six real pipeline stages as a row of passport stamps on a dotted route. A
 * stamp lands (a 160 ms press) only when the server reports that stage finished, so the row
 * follows real events and never shows made up progress. AI stages are outlined, code stages
 * filled and search dashed, the same rule as the How it works beat.
 * Story beat: 1 (Hook) on the hero card while the first question is scanned, and the scan strip
 * (Pipeline) for follow-ups and the recorded answer.
 * Props: `times` (server stage timings, ms), `running`, `failed`; `startedAt` only feeds the
 * live elapsed readout, which the parent draws.
 */
import type { CSSProperties } from 'react'

import { OWNER_LABEL, STAGE_INFO, formatMs } from '../../lib/format'
import { STAGES, type StageTimes } from '../../lib/types'
import { Icon } from '../Icon'

const TILT = [-6, 4, -3, 5, -5, 3]

interface Props {
  times: StageTimes
  running: boolean
  failed: boolean
}

export function StageStamps({ times, running, failed }: Props) {
  const doneCount = STAGES.filter((s) => times[s] !== undefined).length
  const current = running || failed ? STAGES[doneCount] : undefined
  const progress = Math.min(1, doneCount / (STAGES.length - 1))

  return (
    <div className="pp-stages">
      <span className="pp-route" aria-hidden="true" style={{ '--p': progress } as CSSProperties}>
        <span className="pp-route-fill">
          <i />
        </span>
      </span>
      <ol className="pp-stage-row">
        {STAGES.map((stage, i) => {
          const info = STAGE_INFO[stage]
          const ms = times[stage]
          const state =
            ms !== undefined ? 'done' : stage === current ? (failed ? 'stopped' : 'active') : 'idle'
          return (
            <li
              key={stage}
              className={`pp-stage is-${state} who-${info.who.toLowerCase()}`}
              style={{ '--rot': `${TILT[i] ?? 0}deg` } as CSSProperties}
            >
              <span className="pp-stage-mark" aria-hidden="true">
                {state === 'done' ? (
                  <Icon name="check" />
                ) : state === 'stopped' ? (
                  <Icon name="cross" />
                ) : (
                  <span className="mono">{i + 1}</span>
                )}
              </span>
              <span className="pp-stage-label">
                {info.label}
                <span className="sr-only">
                  {`, ${OWNER_LABEL[info.who]}, `}
                  {state === 'done' ? 'done' : state === 'active' ? 'in progress' : state === 'stopped' ? 'stopped' : 'waiting'}
                </span>
              </span>
              <span className="pp-stage-ms mono" aria-hidden="true">
                {ms !== undefined ? formatMs(ms) : OWNER_LABEL[info.who]}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        {current && running ? `${STAGE_INFO[current].label} in progress` : ''}
      </p>
    </div>
  )
}

/** The note for the stage in progress, for a single quiet line under the row. */
export function currentStageNote(times: StageTimes, running: boolean): string | null {
  if (!running) return null
  const stage = STAGES.find((s) => times[s] === undefined)
  return stage ? `${STAGE_INFO[stage].label}: ${STAGE_INFO[stage].note}` : null
}
