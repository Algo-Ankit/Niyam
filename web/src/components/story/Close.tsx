/**
 * Close: story beat 8. One CTA with a fresh reason to act, and the paper plane landing on the
 * deadline square of the mark (ScrollPlane on wide screens, PlaneScene elsewhere).
 * Props: `onAsk` focuses the live question box, `onSample` plays
 * the recorded answer (null once a conversation exists), `busy` disables it while one runs.
 */
import { Icon } from '../Icon'
import { Chapter } from './Chapter'
import { PlaneScene } from './PlaneScene'

export function Close({
  onAsk,
  onSample,
  busy,
}: {
  onAsk: () => void
  onSample: (() => void) | null
  busy: boolean
}) {
  return (
    <section className="beat beat-close" aria-labelledby="close-title">
      <div className="wrap close-grid">
        <div className="beat-head">
          <Chapter n={8}>Your turn</Chapter>
          <h2 id="close-title" className="display beat-title close-title">
            One message. No account. Your dates.
          </h2>
          <p className="beat-lede">
            Type your program end date and any OPT dates you have. Take the answer, and the
            paragraph behind it, to your DSO.
          </p>
          <div className="beat-actions">
            <button type="button" className="btn btn-primary" onClick={onAsk}>
              Check my deadlines
            </button>
            {onSample && (
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={onSample}>
                <Icon name="play" />
                Watch a recorded answer
              </button>
            )}
          </div>
        </div>
        <div className="close-art">
          {/* Wide screens: ScrollPlane lands on this square. Phones and reduced motion: PlaneScene. */}
          <div className="close-target" aria-hidden="true">
            <span className="close-runway">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} className={i === 8 ? 'is-deadline' : undefined} />
              ))}
            </span>
            <span className="close-target-note mono">
              <span>Day 1</span>
              <span>Deadline</span>
            </span>
          </div>
          <div className="close-art-fallback">
            <PlaneScene variant="land" />
          </div>
        </div>
      </div>
    </section>
  )
}
