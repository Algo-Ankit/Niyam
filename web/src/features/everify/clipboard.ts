/**
 * copyText: writes text to the clipboard and resolves true on success, false otherwise.
 * Used by EVerifyCard before it opens the official search. A short timeout keeps the click's
 * user activation alive for the window.open that follows, so a slow or pending permission
 * prompt never turns into a blocked tab.
 */

const COPY_TIMEOUT_MS = 800

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), COPY_TIMEOUT_MS)
  })
  const write = navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  )
  try {
    return await Promise.race([write, timeout])
  } finally {
    clearTimeout(timer)
  }
}
