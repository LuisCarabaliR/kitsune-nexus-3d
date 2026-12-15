import type { Station } from '../data/stations'
export type DiscoveryState = { activated: boolean; paused: boolean }
export function toggleDiscovery(state: DiscoveryState, station: Station['id']): DiscoveryState {
  if (!state.activated) return { activated: true, paused: false }
  return station === 'mecha' ? { activated: true, paused: !state.paused } : { activated: false, paused: false }
}
