/**
 * Chapter, BeatHead and useReveal: the shared opening of every story beat.
 * Chapter is the numbered label ("02 / 08"); the numbers are real, the beats are a fixed
 * sequence of eight, so the counter tells a reader where they are and how much is left.
 * BeatHead is the label, the display headline and one supporting line, revealed once in view.
 * useReveal returns a ref and a flag that turns true the first time the element is in view;
 * CSS (.rv items inside a container marked .is-in) does the actual fade and rise. The visual
 * counter is hidden from screen readers, which hear "Chapter 2 of 8: The problem" instead.
 * Story beat: shared by beats 2 to 8.
 * Props: Chapter takes `n` (1 to 8) and the chapter name. BeatHead takes `n`, `chapter`, the
 * headline `id` and `title`, an optional `lede`, `align` ("center" for single column beats,
 * "start" for split layouts) and optional `children` (actions under the lede). No data.
 */
import { useInView } from 'motion/react'
import { useRef, type CSSProperties, type ReactNode } from 'react'

export const CHAPTER_COUNT = 8

export function Chapter({ n, children }: { n: number; children: string }) {
  return (
    <p className="chapter label">
      <span className="chapter-square" aria-hidden="true" />
      <span className="chapter-count" aria-hidden="true">
        {String(n).padStart(2, '0')} / {String(CHAPTER_COUNT).padStart(2, '0')}
      </span>
      <span className="sr-only">
        Chapter {n} of {CHAPTER_COUNT}:{' '}
      </span>
      <span className="chapter-sep" aria-hidden="true" />
      <span className="chapter-name">{children}</span>
    </p>
  )
}

/** One-shot in-view flag. The bottom margin waits until the element is clearly on screen. */
export function useReveal<T extends Element>(amount = 0.2) {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { once: true, amount, margin: '0px 0px -8% 0px' })
  return [ref, inView] as const
}

/** Stagger index for a .rv item; the delay itself lives in CSS. */
export const rv = (i: number) => ({ ['--rv' as string]: i }) as CSSProperties

export function BeatHead({
  n,
  chapter,
  id,
  title,
  lede,
  align = 'center',
  children,
}: {
  n: number
  chapter: string
  id: string
  title: string
  lede?: ReactNode
  align?: 'center' | 'start'
  children?: ReactNode
}) {
  const [ref, inView] = useReveal<HTMLDivElement>(0.4)
  return (
    <div ref={ref} className={`beat-head beat-head-${align} reveal${inView ? ' is-in' : ''}`}>
      <div className="rv" style={rv(0)}>
        <Chapter n={n}>{chapter}</Chapter>
      </div>
      <h2 id={id} className="display beat-title rv" style={rv(1)}>
        {title}
      </h2>
      {lede && (
        <p className="beat-lede rv" style={rv(2)}>
          {lede}
        </p>
      )}
      {children && (
        <div className="beat-actions rv" style={rv(3)}>
          {children}
        </div>
      )}
    </div>
  )
}
