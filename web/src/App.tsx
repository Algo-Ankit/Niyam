import { MotionConfig } from 'motion/react'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'

import { AskForm } from './components/AskForm'
import { ErrorNotice } from './components/ErrorNotice'
import { Hero } from './components/Hero'
import { Pipeline } from './components/Pipeline'
import { HeroScanContext, type HeroScan, type ScanState } from './components/passport/scan'
import { SiteNav } from './components/story/SiteNav'
import { RememberDates, profileFromCard, useSavedProfile } from './features/profile'
import { RuleWatchBanner } from './features/rulewatch'
import { SharedQuestion } from './features/share'
import { ask, fetchHealth } from './lib/api'
import { DEMO_AS_OF, DEMO_MESSAGE, replay } from './lib/demo'
import { localToday } from './lib/format'
import {
  AskError,
  MAX_HISTORY_TURNS,
  type ConversationTurn,
  type HistoryTurn,
  type Reply,
  type Stage,
  type StageTimes,
} from './lib/types'
import { valuesFromFields } from './components/passport/record'
import { useSecondsLeft } from './lib/useSecondsLeft'
import { scrollToElement, useSmoothScroll } from './lib/useSmoothScroll'

// Below the fold and desktop only work loads after first paint, so phones paint the hero sooner.
const StoryBeats = lazy(() => import('./components/story/StoryBeats'))
const ScrollPlane = lazy(() => import('./components/story/ScrollPlane').then((m) => ({ default: m.ScrollPlane })))
const Results = lazy(() => import('./components/Results').then((m) => ({ default: m.Results })))
const Footer = lazy(() => import('./components/Footer').then((m) => ({ default: m.Footer })))

type Phase =
  | { kind: 'idle' }
  | { kind: 'running'; startedAt: number; sample: boolean }
  | { kind: 'error'; error: AskError }

interface SampleRun {
  reply: Reply
  asOf: string
  times: StageTimes
}

export function App() {
  const [turns, setTurns] = useState<ConversationTurn[]>([])
  const [sampleRun, setSampleRun] = useState<SampleRun | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [times, setTimes] = useState<StageTimes>({})
  const [snapshot, setSnapshot] = useState<string | null>(null)
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null)
  // Presentation only: true once the hero card sent the first question, so that question is
  // scanned on the card in place instead of in the pipeline strip below the hero.
  const [heroScan, setHeroScan] = useState(false)
  const secondsLeft = useSecondsLeft(blockedUntil)
  useSmoothScroll()
  const lastMessage = useRef<string | null>(null)
  const nextTurnId = useRef(1)
  const controller = useRef<AbortController | null>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLDivElement>(null)

  // "Remember my dates on this device": the hero card starts from what was saved when the page
  // loaded, and each edit is saved while the switch is on. Turning the switch on saves the card
  // as it stands, so a student who filled the card first does not have to edit it again.
  const profile = useSavedProfile()
  const [savedAtLoad] = useState(() => profile.values)
  const latestFields = useRef<Record<string, string> | null>(null)
  const { enabled: remember, save: saveProfile } = profile
  function saveProfileFields(fields: Record<string, string>) {
    latestFields.current = fields
    if (remember) saveProfile(toProfile(fields))
  }
  useEffect(() => {
    if (remember && latestFields.current) saveProfile(toProfile(latestFields.current))
  }, [remember, saveProfile])

  useEffect(() => {
    const abort = new AbortController()
    fetchHealth(abort.signal)
      .then((health) => setSnapshot(health.corpus_snapshot))
      .catch(() => setSnapshot(null))
    return () => abort.abort()
  }, [])

  function resetConversation() {
    controller.current?.abort()
    controller.current = null
    lastMessage.current = null
    setTurns([])
    setSampleRun(null)
    setTimes({})
    setPhase({ kind: 'idle' })
  }

  async function run(message: string, sample: boolean) {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    const asOf = sample ? DEMO_AS_OF : localToday()
    if (!sample) {
      lastMessage.current = message
      setSampleRun(null)
    }
    const collectedTimes: StageTimes = {}
    const onStage = (stage: Stage, ms: number) => {
      collectedTimes[stage] = ms
      setTimes((t) => ({ ...t, [stage]: ms }))
    }
    setTimes({})
    setPhase({ kind: 'running', startedAt: performance.now(), sample })
    // The first question is scanned in place on the hero card, so the page stays put until its
    // reply arrives (see the glide effect below). Follow-ups and the recorded answer scroll now.
    if (turns.length > 0 || sample) {
      const scrollTarget = turns.length > 0 && !sample ? activeRef.current : resultsRef.current
      requestAnimationFrame(() => {
        if (scrollTarget) scrollToElement(scrollTarget, 'start')
      })
    }
    try {
      if (sample) {
        const reply = await replay(onStage, abort.signal)
        setSampleRun({ reply, asOf, times: collectedTimes })
        setPhase({ kind: 'idle' })
        return
      }
      const context =
        turns.length > 0
          ? {
              history: turns.slice(-MAX_HISTORY_TURNS).map(
                (t): HistoryTurn => ({
                  question: (t.reply.question || t.message).slice(0, 500),
                  answer: t.reply.explanation ? t.reply.explanation.slice(0, 1500) : null,
                }),
              ),
              priorFacts: turns[turns.length - 1]?.reply.facts ?? null,
            }
          : undefined
      const reply = await ask(message, asOf, onStage, abort.signal, context)
      const turn: ConversationTurn = {
        id: nextTurnId.current++,
        message,
        reply,
        asOf,
        times: collectedTimes,
      }
      setTurns((prev) => [...prev, turn])
      setPhase({ kind: 'idle' })
    } catch (error) {
      if (abort.signal.aborted) return
      const askError =
        error instanceof AskError ? error : new AskError('internal', 'Something went wrong.')
      if (askError.kind === 'limited' && askError.retryAfterSeconds !== null) {
        setBlockedUntil(Date.now() + askError.retryAfterSeconds * 1000)
      }
      setPhase({ kind: 'error', error: askError })
    }
  }

  const running = phase.kind === 'running'
  const blockedSeconds = blockedUntil !== null && secondsLeft > 0 ? secondsLeft : 0
  const stageStarted = Object.keys(times).length > 0
  const hasConversation = turns.length > 0
  const earlierTurns = hasConversation ? turns.slice(0, -1) : []
  const latestTurn = hasConversation ? (turns[turns.length - 1] ?? null) : null
  // Hidden for a refusal before any stage (D74) and for a greeting or unrelated reply (D72):
  // in both cases the six-stage tracker would show an empty, misleading "Stopped".
  // The first question from the hero card shows its stages on the card itself.
  const firstOnCard = heroScan && !hasConversation
  const showActivePipeline = (running || (phase.kind === 'error' && stageStarted)) && !firstOnCard
  const showLatestPipeline =
    !showActivePipeline &&
    latestTurn !== null &&
    latestTurn.reply.kind === 'question' &&
    !(heroScan && turns.length === 1)
  const showSamplePipeline = !hasConversation && !showActivePipeline && sampleRun !== null
  const retryable =
    phase.kind === 'error' &&
    ['busy', 'internal', 'network'].includes(phase.error.kind) &&
    lastMessage.current !== null

  const firstTurn = turns[0] ?? null
  // The card is checked only when it asked the conversation's first question; after a toolkit or
  // shared-link question it stays editable, since its own fields were never sent.
  const heroState: ScanState = hasConversation
    ? heroScan
      ? 'checked'
      : 'idle'
    : !heroScan
      ? 'idle'
      : running && phase.kind === 'running' && !phase.sample
        ? 'scanning'
        : phase.kind === 'error'
          ? 'failed'
          : 'idle'
  const heroScanValue: HeroScan = {
    state: heroState,
    times: firstTurn ? firstTurn.times : times,
    startedAt: heroState === 'scanning' && phase.kind === 'running' ? phase.startedAt : null,
    showStages: firstTurn ? firstTurn.reply.kind === 'question' : heroState === 'scanning' || stageStarted,
    asOf: firstTurn ? firstTurn.asOf : heroState === 'idle' ? null : localToday(),
  }

  // Once the first reply (or its error) arrives, the Checked or Stopped stamp lands on the card,
  // then the page glides so the card's scan row sits under the nav and the answer right below.
  const previousHeroState = useRef<ScanState>('idle')
  useEffect(() => {
    const previous = previousHeroState.current
    previousHeroState.current = heroState
    if (previous !== 'scanning' || (heroState !== 'checked' && heroState !== 'failed')) return
    const timer = window.setTimeout(() => {
      const target = document.getElementById('passport-scan')
      if (target) scrollToElement(target, 'start')
    }, heroState === 'checked' ? 380 : 220)
    return () => window.clearTimeout(timer)
  }, [heroState])

  // With a conversation already started elsewhere, the editable card asks a follow-up and stays open.
  function askFromHero(message: string) {
    if (!hasConversation) setHeroScan(true)
    void run(message, false)
  }

  // A question composed by a toolkit tool or opened from a share link. Before the first answer it
  // is asked below the hero (the hero card keeps the student's own fields), so the page moves to
  // where the answer appears.
  function askBelow(message: string) {
    if (!hasConversation) {
      setHeroScan(false)
      requestAnimationFrame(() => {
        if (resultsRef.current) scrollToElement(resultsRef.current, 'start')
      })
    }
    void run(message, false)
  }

  function playSample() {
    setHeroScan(false)
    void run(DEMO_MESSAGE, true)
  }

  function newConversation() {
    setHeroScan(false)
    resetConversation()
  }

  // Story replay buttons follow the hero's rule: no recorded replay once a real conversation exists.
  const storySample = hasConversation ? null : playSample

  // Every "Check my deadlines" CTA lands in the live question box: the hero box before the first
  // answer, the follow-up box once a conversation exists.
  function focusAsk() {
    const box = document.getElementById(hasConversation ? 'followup-message' : 'message')
    if (!box) return
    scrollToElement(box, 'center')
    box.focus({ preventScroll: true })
  }

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#ask">
        Skip to the question box
      </a>
      <SiteNav onAsk={focusAsk} onSample={storySample} busy={running} />
      <RuleWatchBanner />
      <main className="page">
        <Suspense fallback={null}>
          <ScrollPlane />
        </Suspense>
        <Hero snapshot={snapshot}>
          {/* Opened from a "Share with your DSO" link: the shared question waits for a click. */}
          <SharedQuestion onAsk={askBelow} busy={running} />
          {/* One card for the whole first question: editable, then scanned in place, then checked
              with the conversation line under it. */}
          <HeroScanContext value={heroScanValue}>
            <AskForm
              busy={running}
              blockedSeconds={blockedSeconds}
              sampleMessage={DEMO_MESSAGE}
              onAsk={askFromHero}
              onSample={playSample}
              turnCount={turns.length}
              onReset={newConversation}
              initialFields={savedAtLoad}
              onFieldsChange={saveProfileFields}
              guidedExtra={<RememberDates profile={profile} disabled={running} />}
            />
          </HeroScanContext>
        </Hero>

        <div ref={resultsRef} className="results-anchor">
          {/* The answer view is a separate chunk; it is already loaded with the story by the time an answer arrives. */}
          <Suspense fallback={null}>
          {earlierTurns.map((turn, idx) => (
            <details key={turn.id} className="card prior-turn">
              <summary className="prior-turn-summary">
                <div className="prior-turn-head">
                  <span className="asked">Question {idx + 1}</span>
                  <span className="prior-turn-q">{turn.reply.question || turn.message}</span>
                </div>
                {turn.reply.explanation && (
                  <p className="prior-turn-preview muted small">{turn.reply.explanation}</p>
                )}
              </summary>
              <div className="prior-turn-body">
                <Results
                  reply={turn.reply}
                  asOf={turn.asOf}
                  sample={false}
                  turnPrefix={`t${turn.id}-`}
                />
              </div>
            </details>
          ))}

          {latestTurn && (
            <>
              {showLatestPipeline && (
                <Pipeline
                  times={latestTurn.times}
                  running={false}
                  startedAt={null}
                  failed={false}
                />
              )}
              <Results
                key={latestTurn.id}
                reply={latestTurn.reply}
                asOf={latestTurn.asOf}
                sample={false}
                turnPrefix={`t${latestTurn.id}-`}
              />
            </>
          )}

          <div ref={activeRef} className="results-anchor">
            {showSamplePipeline && sampleRun && (
              <>
                <Pipeline
                  times={sampleRun.times}
                  running={false}
                  startedAt={null}
                  failed={false}
                />
                <Results
                  reply={sampleRun.reply}
                  asOf={sampleRun.asOf}
                  sample={true}
                  turnPrefix="sample-"
                />
              </>
            )}

            {showActivePipeline && (
              <Pipeline
                times={times}
                running={running}
                startedAt={phase.kind === 'running' ? phase.startedAt : null}
                failed={phase.kind === 'error'}
              />
            )}

            {phase.kind === 'error' && (
              <ErrorNotice
                error={phase.error}
                secondsLeft={blockedSeconds}
                onRetry={
                  retryable && blockedSeconds === 0
                    ? () => void run(lastMessage.current ?? '', false)
                    : null
                }
              />
            )}

            {hasConversation && (
              <AskForm
                busy={running}
                blockedSeconds={blockedSeconds}
                sampleMessage={DEMO_MESSAGE}
                onAsk={(message) => void run(message, false)}
                onSample={playSample}
                followUp
                turnCount={turns.length}
                onReset={newConversation}
              />
            )}
          </div>
          </Suspense>
        </div>

        <Suspense fallback={null}>
          <StoryBeats
            snapshot={snapshot}
            busy={running}
            onAsk={focusAsk}
            onSample={storySample}
            onAskBelow={askBelow}
          />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer snapshot={snapshot} />
      </Suspense>
    </MotionConfig>
  )
}

/** The hero card's flat fields (yes boxes as "yes") in the saved profile's form ("true"/"false"). */
function toProfile(fields: Record<string, string>): Record<string, string> {
  const { topicId, values } = valuesFromFields(fields)
  return profileFromCard(topicId ?? 'opt', values)
}
