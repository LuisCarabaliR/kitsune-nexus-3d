import type { Station } from '../data/stations'
export type DiscoveryState = { activated: boolean; paused: boolean }
export function nearDiscovery(position: readonly [number, number, number]): boolean { return Math.hypot(position[0] - 6, position[2] + 5) < 2 }
export function toggleDiscovery(state: DiscoveryState, station: Station['id']): DiscoveryState {
  if (!state.activated) return { activated: true, paused: false }
  return station === 'mecha' ? { activated: true, paused: !state.paused } : { activated: false, paused: false }
}
