/**
 * Chapter: the numbered label that opens each story beat. The numbers are real: the beats are a
 * fixed sequence of eight, and the counter tells a reader where they are and how much is left.
 */
export const CHAPTER_COUNT = 8

export function Chapter({ n, children }: { n: number; children: string }) {
  return (
    <p className="chapter label">
      <span className="chapter-square" aria-hidden="true" />
      <span className="chapter-count">
        {String(n).padStart(2, '0')} / {String(CHAPTER_COUNT).padStart(2, '0')}
      </span>
      <span>{children}</span>
    </p>
  )
}
