/**
 * profile: "Remember my dates on this device" for the guided passport card in AskForm.
 * Public API: useSavedProfile (the state, stored in localStorage under niyam.profile.v1 only
 * while switched on), RememberDates (the switch, Forget button and privacy note), and the
 * card helpers profileFromCard / cardFromProfile that convert the card's Values to and from the
 * saved Record<string, string>.
 */
export { RememberDates } from './RememberDates'
export { useSavedProfile, type SavedProfile } from './useSavedProfile'
export { cardFromProfile, profileFromCard, hasSavedDates, type RestoredCard } from './card'
export { PROFILE_KEY, type ProfileValues } from './storage'
