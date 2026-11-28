/**
 * Close: story beat 9, the finale. One message, two ways in, and the paper plane landing on the
 * deadline square of a runway of days (ScrollPlane from 1320px wide, PlaneScene below that and
 * under reduced motion; close.css switches between them at the same width).
 * Props: `onAsk` focuses the live question box, `onSample` plays the recorded answer (null once a
 * conversation exists), `busy` disables it while one runs.
 *
 * Landing contract with ScrollPlane: `.close-target` holds the day squares, the last one carries
 * `is-deadline`, and ScrollPlane toggles `landed` on `.close-target` at touchdown. The plane
 * approaches from the upper left, so the deadline must stay the right most square of one row.
 * The panel behind the beat is drawn on the section itself, below the fixed plane layer, so the
 * plane always flies over it.
 */
import { Icon } from '../Icon'
import { Photo, STORY_PHOTOS } from '../media'
import { Chapter } from './Chapter'
import { PlaneScene } from './PlaneScene'

const RUNWAY_DAYS = 9
const PROMISES = ['No sign up', 'Kept in this tab only', 'Every rule cited to 8 CFR 214.2(f)']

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
      <div className="wrap">
        <Photo {...STORY_PHOTOS.wing} className="beat-photo beat-photo-lead" />
      </div>
      <div className="wrap close-grid">
        <div className="beat-head close-copy">
          <Chapter n={9}>Your turn</Chapter>
          <h2 id="close-title" className="display beat-title close-title">
            One message. No account. Your dates.
          </h2>
          <p className="beat-lede close-lede">
            Type your program end date and any OPT dates you have. Take the answer, and the
            paragraph behind it, to your DSO.
          </p>
          <div className="beat-actions close-actions">
            <button type="button" className="btn btn-primary close-cta" onClick={onAsk}>
              Check my deadlines
              <Icon name="forward" />
            </button>
            {onSample && (
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={onSample}>
                <Icon name="play" />
                Watch a recorded answer
              </button>
            )}
          </div>
          <ul className="close-promises" aria-label="What to expect">
            {PROMISES.map((promise) => (
              <li key={promise}>{promise}</li>
            ))}
          </ul>
        </div>
        <div className="close-art">
          {/* From 1320px: ScrollPlane lands on this square. Narrower or reduced motion: PlaneScene. */}
          <div className="close-target" aria-hidden="true">
            <span className="close-target-head mono">
              <span>Your window</span>
              <span className="close-target-dot" />
            </span>
            <span className="close-runway">
              {Array.from({ length: RUNWAY_DAYS }, (_, i) => (
                <i key={i} className={i === RUNWAY_DAYS - 1 ? 'is-deadline' : undefined} />
              ))}
            </span>
            <span className="close-target-note mono">
              <span>Day 1</span>
              <span className="close-target-deadline">Deadline</span>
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
