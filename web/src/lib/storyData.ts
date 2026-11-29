/**
 * Content shared by the landing story beats. Everything here is either the recorded live answer
 * (the same fixture "Watch a recorded answer" replays) or a rule taken from src/niyam/rules/opt.py,
 * so the story never shows a number the product does not compute. The one exception is the
 * guess in Tension, labelled as a guess and shown struck out.
 */
import recorded from '../fixtures/opt-filing-window.json'
import type { Reply } from './types'

export const RECORDED = recorded as Reply

/** The clocks the rules engine tracks, in the regulation's own units. */
export const CLOCKS = [
  { value: '90 days', what: 'before your program ends, OPT filing opens' },
  { value: '30 days', what: 'after it ends, OPT filing closes' },
  { value: '30 days', what: 'from your DSO recommendation to file' },
  { value: '14 months', what: 'after program end to finish OPT' },
  { value: '90 days', what: 'of unemployment allowed on OPT' },
  { value: '150 days', what: 'of unemployment with STEM OPT' },
  { value: '30 days', what: 'to leave or change status after OPT' },
  { value: '90 days', what: 'before OPT ends, STEM filing opens' },
  { value: '60 days', what: 'from the STEM recommendation to file' },
  { value: '24 months', what: 'of STEM OPT' },
  { value: '6 months', what: 'between STEM validation reports' },
  { value: '10 days', what: 'to report a new STEM employer' },
  { value: '12 months', what: 'until the STEM self evaluation, plus 10 days to submit' },
] as const
