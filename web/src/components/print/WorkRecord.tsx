/**
 * WorkRecord: the "Niyam student work record" card in the passport visual language, as the cover
 * block of the printed answer. A landscape data page (about 1.42 to 1) on a faint guilloche of
 * thin sine waves, a top band, the Niyam mark in the photo slot, mono fields, a round DEADLINE
 * stamp and two machine readable style lines built only from what the student typed.
 * Story beat: none (printed document). Props: `facts` from the reply, `asOf` (YYYY-MM-DD),
 * `deadline` (the headline finding or null), `stem` true when the answer is about STEM OPT.
 * It is a Niyam record and must never imitate an official document: no seals, flags or numbers.
 */
import { factLabel, formatDate, formatValue, workRecordLines } from '../../lib/format'
import { Mark } from '../Icon'

const WAVES = 16
const WIDTH = 600
const HEIGHT = 420

/** One sine wave across the card, sampled every 6 units so the curve stays smooth when printed. */
function wave(i: number, family: number): string {
  const base = 14 + i * ((HEIGHT - 28) / (WAVES - 1))
  const amp = 7 + (i % 3) * 2
  const length = 140 + family * 36
  const phase = i * 0.55 + family * 1.7
  const points: string[] = []
  for (let x = 0; x <= WIDTH; x += 6) {
    const y = base + amp * Math.sin((x / length) * Math.PI * 2 + phase)
    points.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(2)}`)
  }
  return points.join('')
}

const GUILLOCHE = [0, 1].map((family) =>
  Array.from({ length: WAVES }, (_, i) => wave(i, family)).join(''),
)

export function Guilloche() {
  return (
    <svg
      className="wr-guilloche"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={GUILLOCHE[0]} fill="none" stroke="var(--sky-2)" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
      <path d={GUILLOCHE[1]} fill="none" stroke="var(--line-strong)" strokeWidth="0.5" strokeOpacity="0.6" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

interface Props {
  facts: Record<string, unknown>
  asOf: string
  deadline: { closes: string } | null
  stem: boolean
}

export function WorkRecord({ facts, asOf, deadline, stem }: Props) {
  const fields = Object.entries(facts).filter(
    ([, value]) => value !== null && !(Array.isArray(value) && value.length === 0),
  )
  const [line1, line2] = workRecordLines(facts)

  return (
    <section className="wr" aria-label="Niyam student work record">
      <Guilloche />
      <div className="wr-band">
        <span>NIYAM</span>
        <span className="wr-band-title">Student work record</span>
        <span>{stem ? 'F-1 / STEM OPT' : 'F-1 / OPT'}</span>
      </div>
      <div className="wr-body">
        <div className="wr-photo" aria-hidden="true">
          <Mark size={48} />
        </div>
        <dl className="wr-fields">
          {fields.map(([name, value]) => (
            <div key={name}>
              <dt>{factLabel(name)}</dt>
              <dd>{formatValue(value)}</dd>
            </div>
          ))}
          <div>
            <dt>Asked on</dt>
            <dd>{formatDate(asOf)}</dd>
          </div>
          {fields.length === 0 && (
            <div>
              <dt>Dates given</dt>
              <dd>None found</dd>
            </div>
          )}
        </dl>
      </div>
      {deadline && (
        <div className="wr-stamp">
          <span className="wr-stamp-word">Deadline</span>
          <span className="wr-stamp-date">{formatDate(deadline.closes)}</span>
        </div>
      )}
      <div className="wr-mrz" aria-hidden="true">
        <span>{line1}</span>
        <span>{line2}</span>
      </div>
      <p className="wr-note">Niyam work record. Not an official document.</p>
    </section>
  )
}
