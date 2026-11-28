/**
 * Objections: story beat 8. Answers the three reasons people leave (is it legal advice, can the
 * AI invent a date, what happens to my message) plus scope and quota, then compares Niyam with
 * what students use today. Every answer is checked against the code (see docs/REVAMP_NOTES.md,
 * "Privacy facts"); the comparison admits where the DSO wins. Props: none.
 *
 * The accordion is native details and summary, so it works without script and with the
 * keyboard; opening fades and lifts the answer in (opacity and transform only, no height).
 * The comparison gets the full content width under the questions, with fixed column widths so
 * no cell collapses into a stack of words. On phones the table is swapped for one card per
 * option, holding the same claims; only one of the two is ever displayed, so assistive
 * technology never reads both.
 */
import { Photo, STORY_PHOTOS } from '../media'
import { BeatHead, rv, useReveal } from './Chapter'

const FAQ = [
  {
    q: 'Is this legal advice?',
    a: 'No. Niyam explains 8 CFR 214.2(f) and computes dates from what you type. Confirm every deadline with your DSO, and bring the cited paragraph with you.',
  },
  {
    q: 'Can Niyam Intelligence make up a date?',
    a: 'Niyam Intelligence never computes a date. It only reads your message and writes the explanation. Plain code computes every date, and if the written answer mentions a date the code did not compute, or a paragraph it was not given, the explanation is hidden and you see only the computed dates.',
  },
  {
    q: 'What happens to what I type?',
    a: "Your message is read by Niyam Intelligence, which runs on Google's Gemini model, to pick out your dates and write the explanation. Quality tracing records the restated question and the structured result, not your original words. There are no accounts, and follow-up questions live only in this tab. Leave out your SEVIS ID, passport and A-number.",
  },
  {
    q: 'What does it cover?',
    a: 'Post-completion OPT filing and start dates, unemployment days, STEM OPT filing, reporting and evaluations, and the H-1B cap-gap extension for F-1 students. It does not cover the H-1B lottery or petition itself, green cards, taxes, visa stamping, or statuses other than F-1. For those, talk to your DSO or an immigration attorney.',
  },
  {
    q: 'Why does it sometimes say the model is busy?',
    a: 'Niyam runs on a free model quota that is sometimes overloaded. Trying again in a minute usually works, and "Watch a recorded answer" always works.',
  },
]

const OPTIONS = ['Email your DSO', 'Read 8 CFR yourself', 'A general chatbot', 'Niyam'] as const

const ROWS: { label: string; cells: [string, string, string, string] }[] = [
  { label: 'Answers right now', cells: ['Office hours', 'If you have an hour', 'Yes', 'Yes'] },
  { label: 'Who does the date math', cells: ['Your DSO', 'You', 'The model', 'Tested code'] },
  { label: 'Shows the exact paragraph', cells: ['Sometimes', 'Yes', 'Rarely', 'Yes'] },
  { label: 'Hides an answer with an invented date', cells: ['Not needed', 'Not needed', 'No', 'Yes'] },
  { label: 'Final word on your case', cells: ['Yes', 'No', 'No', 'No, ask your DSO'] },
]

export function Objections() {
  const [bodyRef, bodyIn] = useReveal<HTMLDivElement>(0.15)
  return (
    <section id="faq" className="beat beat-faq" aria-labelledby="faq-title">
      <div className="wrap">
        <BeatHead
          n={8}
          chapter="Questions"
          id="faq-title"
          title="Before you ask."
          lede="What it is, what it is not, and what happens to what you type."
        />

        <Photo {...STORY_PHOTOS.campus} className="beat-photo" />

        <div ref={bodyRef} className={`faq-stack reveal${bodyIn ? ' is-in' : ''}`}>
          <div className="faq-list">
            {FAQ.map((item, i) => (
              <details key={item.q} className="faq rv" style={rv(i)} open={i === 0}>
                <summary>
                  <span>{item.q}</span>
                  <span className="faq-toggle" aria-hidden="true" />
                </summary>
                <div className="faq-body">
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </div>

          <section className="compare-table rv" style={rv(FAQ.length)} aria-labelledby="compare-table-title">
            <div className="compare-table-head">
              <h3 id="compare-table-title" className="label">
                Where to get a first answer
              </h3>
            </div>
            <div className="table-wide">
              <table>
                <colgroup>
                  <col className="col-label" />
                  {OPTIONS.map((o) => (
                    <col key={o} className="col-option" />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Question</span>
                    </th>
                    {OPTIONS.map((o) => (
                      <th key={o} scope="col" className={o === 'Niyam' ? 'is-niyam' : undefined}>
                        {o}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {row.cells.map((cell, i) => (
                        <td key={OPTIONS[i]} className={i === 3 ? 'is-niyam' : undefined}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="option-cards">
              {OPTIONS.map((option, i) => (
                <li key={option} className={`option-card${option === 'Niyam' ? ' is-niyam' : ''}`}>
                  <h4 className="option-name">{option}</h4>
                  <dl>
                    {ROWS.map((row) => (
                      <div key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>{row.cells[i]}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            <p className="small muted compare-table-foot">
              Niyam gets you a cited first answer fast. Your DSO has the final word.
            </p>
          </section>
        </div>
      </div>
    </section>
  )
}
