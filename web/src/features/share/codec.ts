/**
 * codec: pure helpers for "Share with your DSO" links. Used by ShareButton (answer actions row)
 * and SharedQuestion (hero banner).
 *
 * A share link carries only the question message and the as of date, in the URL hash:
 *   #share=<base64url of JSON {"v":1,"m":"<message>","d":"YYYY-MM-DD"}>
 * The hash is never sent to a server, so the dates travel inside the link itself and nothing is
 * stored anywhere. composeShareMessage rebuilds a plain message from reply.facts (worded with
 * factLabel) and reply.question; readShare parses a hash defensively (size cap, base64url and
 * UTF-8 checks, schema check, message length MIN_MESSAGE to MAX_MESSAGE) and returns null on
 * anything unexpected.
 */

import { factLabel, isIsoDate } from '../../lib/format'
import type { Reply } from '../../lib/types'

export const SHARE_VERSION = 1
export const MIN_MESSAGE = 3
export const MAX_MESSAGE = 2000

const HASH_KEY = 'share'
/** Upper bound on the encoded payload, well above what a 2000 character message needs. */
const MAX_ENCODED = 12000
const HASH_PATTERN = new RegExp(`^#${HASH_KEY}=([A-Za-z0-9_-]{1,${MAX_ENCODED}})$`)
const SHORT_TEXT = /^[A-Za-z0-9 _-]{1,60}$/

export interface SharedPayload {
  message: string
  asOf: string
}

/** One readable line per known fact, such as "Program ends: 2026-05-15." */
function factLines(facts: Record<string, unknown>): string[] {
  const lines: string[] = []
  for (const [key, value] of Object.entries(facts)) {
    if (value === null || value === undefined) continue
    if (key === 'jobs') {
      lines.push(...jobLines(value))
      continue
    }
    const label = factLabel(key)
    if (isIsoDate(value)) lines.push(`${label}: ${value}.`)
    else if (typeof value === 'boolean') lines.push(`${label}: ${value ? 'yes' : 'no'}.`)
    else if (typeof value === 'number' && Number.isFinite(value)) lines.push(`${label}: ${value}.`)
    else if (typeof value === 'string' && SHORT_TEXT.test(value)) {
      lines.push(`${label}: ${value.replace(/_/g, ' ')}.`)
    }
  }
  return lines
}

function jobLines(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const lines: string[] = []
  value.forEach((job: unknown, i) => {
    if (typeof job !== 'object' || job === null) return
    const { start, end } = job as { start?: unknown; end?: unknown }
    if (!isIsoDate(start)) return
    lines.push(
      isIsoDate(end) ? `Job ${i + 1}: ${start} to ${end}.` : `Job ${i + 1}: from ${start}, still working.`,
    )
  })
  if (value.length === 0) lines.push('Jobs: none.')
  return lines
}

/** Normalizes text: control characters become spaces, runs of spaces collapse. */
function clean(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * The message a share link carries, or null when the reply is not a deadline question (greetings
 * and unrelated replies) or the result would fall outside the allowed length.
 */
export function composeShareMessage(reply: Reply): string | null {
  if (reply.kind !== 'question') return null
  const question = clean(reply.question)
  const parts = [...factLines(reply.facts), question].filter(Boolean)
  const message = clean(parts.join(' '))
  if (message.length < MIN_MESSAGE || message.length > MAX_MESSAGE) return null
  return message
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

export function encodeShare(payload: SharedPayload): string {
  return toBase64Url(JSON.stringify({ v: SHARE_VERSION, m: payload.message, d: payload.asOf }))
}

/** Parses the part after "#share=". Returns null for anything that does not match the schema. */
export function decodeShare(encoded: string): SharedPayload | null {
  if (encoded.length === 0 || encoded.length > MAX_ENCODED) return null
  const json = fromBase64Url(encoded)
  if (json === null) return null
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  const { v, m, d } = data as { v?: unknown; m?: unknown; d?: unknown }
  if (v !== SHARE_VERSION || typeof m !== 'string' || !isIsoDate(d)) return null
  // Rejects calendar impossibilities such as 2026-02-31, which Date would roll forward.
  const day = new Date(`${d}T00:00:00Z`)
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== d) return null
  const message = clean(m)
  if (message.length < MIN_MESSAGE || message.length > MAX_MESSAGE) return null
  return { message, asOf: d }
}

/** The full link for this page with the payload in the hash. Query strings are dropped. */
export function buildShareUrl(payload: SharedPayload): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#${HASH_KEY}=${encodeShare(payload)}`
}

/** Reads the current page hash. Safe to call during render; returns null outside a browser. */
export function readShare(): SharedPayload | null {
  if (typeof window === 'undefined') return null
  const match = HASH_PATTERN.exec(window.location.hash)
  return match?.[1] ? decodeShare(match[1]) : null
}

/** Removes a share hash from the address bar without adding a history entry or scrolling. */
export function clearShare(): void {
  if (typeof window === 'undefined' || !HASH_PATTERN.test(window.location.hash)) return
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', `${pathname}${search}`)
}
