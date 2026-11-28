/**
 * useRuleWatch: loads the Rule watch documents for RuleWatchBanner and RuleWatchPanel.
 * Returns { status: 'loading' | 'ready' | 'error', docs, retry }. A cached list (six hours,
 * sessionStorage) is used at once; otherwise one shared request runs and is released on unmount.
 */
import { useCallback, useEffect, useState } from 'react'

import { fetchRuleDocs, readCache, type RuleDoc } from './federalRegister'

export type WatchStatus = 'loading' | 'ready' | 'error'

export interface RuleWatch {
  status: WatchStatus
  docs: RuleDoc[]
  retry: () => void
}

export function useRuleWatch(): RuleWatch {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ status: WatchStatus; docs: RuleDoc[] }>(() => {
    const cached = readCache()
    return cached ? { status: 'ready', docs: cached } : { status: 'loading', docs: [] }
  })

  useEffect(() => {
    let live = true
    const { promise, release } = fetchRuleDocs()
    promise.then(
      (docs) => {
        if (live) setState({ status: 'ready', docs })
      },
      () => {
        if (live) setState({ status: 'error', docs: [] })
      },
    )
    return () => {
      live = false
      release()
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', docs: [] })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
