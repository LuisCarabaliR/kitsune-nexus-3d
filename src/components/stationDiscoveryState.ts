import type { Station } from '../data/stations'
export type DiscoveryState = { activated: boolean; paused: boolean }
export function nearDiscovery(position: readonly [number, number, number]): boolean { return Math.hypot(position[0] - 6, position[2] + 5) < 2 }
export function toggleDiscovery(state: DiscoveryState, _station: Station['id']): DiscoveryState {
  return { activated: !state.activated, paused: false }
}
