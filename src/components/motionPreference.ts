import { useSyncExternalStore } from 'react'

const key = 'kitsune-reduced-motion'
const eventName = 'kitsune-motion-change'
function readPreference(): boolean {
  try {
    const saved = window.localStorage.getItem(key)
    return saved === null ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) : saved === 'true'
  } catch { return false }
}
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback)
  window.addEventListener('storage', callback)
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  media?.addEventListener?.('change', callback)
  return () => { window.removeEventListener(eventName, callback); window.removeEventListener('storage', callback); media?.removeEventListener?.('change', callback) }
}
export function useReducedMotion() { return useSyncExternalStore(subscribe, readPreference, () => false) }
export function setReducedMotion(value: boolean) {
  try { window.localStorage.setItem(key, String(value)) } catch { /* Storage may be unavailable. */ }
  window.dispatchEvent(new Event(eventName))
}
