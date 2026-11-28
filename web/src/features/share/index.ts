/**
 * Public API of the share feature ("Share with your DSO").
 * ShareButton goes in an answer's actions row; SharedQuestion goes at the top of the hero and
 * shows only when the page was opened from a share link. The codec helpers are exported for
 * tests and for callers that need to know whether a share link is present.
 */

export { ShareButton } from './ShareButton'
export { SharedQuestion } from './SharedQuestion'
export {
  buildShareUrl,
  clearShare,
  composeShareMessage,
  decodeShare,
  encodeShare,
  readShare,
  MAX_MESSAGE,
  MIN_MESSAGE,
  SHARE_VERSION,
  type SharedPayload,
} from './codec'
