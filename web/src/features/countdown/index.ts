/**
 * Public API of the countdown feature: the <Countdown> chip used on the boarding pass and the
 * rule cards in Results, and the pure helpers behind it (labels and urgency tones counted from
 * an answer's as_of date).
 */
export { Countdown } from './Countdown'
export type { CountdownProps } from './Countdown'
export {
  CALM_AFTER_DAYS,
  URGENT_WITHIN_DAYS,
  countdown,
  countdownLabel,
  urgencyTone,
} from './countdownState'
export type { CountdownPhase, CountdownState, CountdownTone } from './countdownState'
