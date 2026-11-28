/**
 * StoryBeats: the story sections below the hero (beats 2 to 9), in reading order. They live in
 * their own chunk that App loads right after first paint, so a phone paints the hero without
 * waiting for code it cannot see yet.
 * Story beat: 2 to 9. Props: the same values App passed to each beat before.
 */
// These styles only matter below the fold, so they travel with this chunk instead of blocking the
// first paint.
import '../../styles/beats.css'
import '../../styles/toolkit.css'
import '../../styles/close.css'

import { HowItWorks } from '../HowItWorks'
import { Close } from './Close'
import { LiveProof } from './LiveProof'
import { Objections } from './Objections'
import { ProofWindow } from './ProofWindow'
import { Tension } from './Tension'
import { Toolkit } from './Toolkit'
import { Turn } from './Turn'

interface Props {
  snapshot: string | null
  busy: boolean
  onAsk: () => void
  onSample: (() => void) | null
  onAskBelow: (message: string) => void
}

export default function StoryBeats({ snapshot, busy, onAsk, onSample, onAskBelow }: Props) {
  return (
    <>
      <Tension />
      <Turn />
      <HowItWorks />
      <LiveProof snapshot={snapshot} />
      <ProofWindow onAsk={onAsk} onSample={onSample} busy={busy} />
      <Toolkit onAsk={onAskBelow} busy={busy} />
      <Objections />
      <Close onAsk={onAsk} onSample={onSample} busy={busy} />
    </>
  )
}
