/**
 * RecordedPrint: the print sheet of the recorded answer, always on the page and marked as the
 * default, so a plain browser print of the homepage produces a complete answer document (the
 * same reply "Watch a recorded answer" replays). Hidden on screen like every print sheet.
 * Story beat: none (printed document). No props; data is the recorded fixture read by demo.ts.
 */
import recorded from '../../fixtures/opt-filing-window.json'
import { DEMO_AS_OF } from '../../lib/demo'
import type { Reply } from '../../lib/types'
import { PrintSheet } from './PrintSheet'

const RECORDED = recorded as Reply

export function RecordedPrint() {
  return <PrintSheet reply={RECORDED} asOf={DEMO_AS_OF} sample isDefault />
}
