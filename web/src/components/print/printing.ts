/**
 * Print control for answer documents. Story beat: none.
 *
 * Contract with print.css: every printable answer is an `article.print-sheet` rendered in place
 * (hidden on screen). The one carrying `data-print-target` is the only thing that prints; when no
 * sheet is marked, the one carrying `data-print-default` (the recorded answer) prints instead, so
 * a plain browser print of the homepage still yields a complete document even without JavaScript
 * print events. When the browser does fire `beforeprint`, an unmarked print picks the first sheet
 * on the page that is not inside a closed <details>.
 */
import { useEffect } from 'react'

const TARGET = 'data-print-target'
const PRINT_TITLE = 'Niyam F-1 work deadlines'

function clearMarks(): void {
  document.querySelectorAll(`[${TARGET}]`).forEach((el) => el.removeAttribute(TARGET))
}

/**
 * Prints one answer sheet. The mark and the document title (which browsers offer as the PDF file
 * name) are restored on `afterprint`, because window.print() returns at once in some browsers.
 */
export function printSheet(sheet: HTMLElement): void {
  clearMarks()
  sheet.setAttribute(TARGET, 'button')
  const title = document.title
  document.title = PRINT_TITLE
  window.addEventListener(
    'afterprint',
    () => {
      sheet.removeAttribute(TARGET)
      document.title = title
    },
    { once: true },
  )
  window.print()
}

let listeners = 0

function onBeforePrint(): void {
  if (document.querySelector(`[${TARGET}]`)) return
  const first = [...document.querySelectorAll<HTMLElement>('article.print-sheet')].find(
    (sheet) => !sheet.closest('details:not([open])'),
  )
  first?.setAttribute(TARGET, 'auto')
}

function onAfterPrint(): void {
  document.querySelectorAll(`[${TARGET}="auto"]`).forEach((el) => el.removeAttribute(TARGET))
}

/** Installs the unmarked print fallback once, however many sheets are mounted. */
export function usePrintFallback(): void {
  useEffect(() => {
    if (listeners++ === 0) {
      window.addEventListener('beforeprint', onBeforePrint)
      window.addEventListener('afterprint', onAfterPrint)
    }
    return () => {
      if (--listeners === 0) {
        window.removeEventListener('beforeprint', onBeforePrint)
        window.removeEventListener('afterprint', onAfterPrint)
      }
    }
  }, [])
}
