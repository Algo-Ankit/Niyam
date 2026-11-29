/*
 * Tick state for the checklists: a set of ticked item ids kept in localStorage under
 * `niyam.checklists.v1` as a JSON array of strings. One in-memory copy is shared by every mounted
 * checklist, so ticking an item under an answer also ticks it in the toolkit tab, and a change in
 * another browser tab arrives through the `storage` event.
 * Used by Checklist.tsx through `useTicks()`. Nothing here leaves the browser.
 */

import { useSyncExternalStore } from 'react'

export const STORAGE_KEY = 'niyam.checklists.v1'

type Ticks = ReadonlySet<string>

const EMPTY: Ticks = new Set()
let ticks: Ticks = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function parse(raw: string | null): Ticks {
  if (!raw) return EMPTY
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return EMPTY
    return new Set(value.filter((id): id is string => typeof id === 'string'))
  } catch {
    return EMPTY
  }
}

// Storage can throw in private windows or when site data is blocked; the lists still work in memory.
function load(): void {
  if (loaded) return
  loaded = true
  try {
    ticks = parse(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    ticks = EMPTY
  }
}

function save(): void {
  try {
    if (ticks.size === 0) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...ticks]))
  } catch {
    // Not saved; the ticks stay for this visit.
  }
}

function emit(): void {
  for (const listener of listeners) listener()
}

function onStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY && event.key !== null) return
  ticks = parse(event.newValue)
  emit()
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

function snapshot(): Ticks {
  load()
  return ticks
}

function serverSnapshot(): Ticks {
  return EMPTY
}

export function setTick(id: string, on: boolean): void {
  load()
  if (ticks.has(id) === on) return
  const next = new Set(ticks)
  if (on) next.add(id)
  else next.delete(id)
  ticks = next
  save()
  emit()
}

export function clearTicks(ids: readonly string[]): void {
  load()
  if (!ids.some((id) => ticks.has(id))) return
  const next = new Set(ticks)
  for (const id of ids) next.delete(id)
  ticks = next
  save()
  emit()
}

/** The current set of ticked item ids; re-renders when any checklist changes. */
export function useTicks(): Ticks {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
