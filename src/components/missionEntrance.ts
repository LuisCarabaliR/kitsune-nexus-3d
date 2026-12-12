import { taxiStopsForWorld } from './neonTaxi'
import type { ExplorerPosition, RoomId } from './roomMovement'
const next: Record<RoomId, RoomId> = { neon: 'wind', wind: 'mecha', mecha: 'neon' }
export function nextWorld(world: RoomId): RoomId { return next[world] }
export function missionEntrances(_world: RoomId): ExplorerPosition[] { return [[-3.5, 0, 6]] }
export function transitEntrances(world: RoomId): ExplorerPosition[] {
  return taxiStopsForWorld(world).map(({ position }) => [position[0] + 4, 0, position[2]])
}
function near(entries: ExplorerPosition[], position: ExplorerPosition): boolean {
  return entries.some(([x, , z]) => Math.hypot(position[0] - x, position[2] - z) < 1.15)
}
export function missionEntranceAt(world: RoomId, position: ExplorerPosition): boolean { return near(missionEntrances(world), position) }
export function transitEntranceAt(world: RoomId, position: ExplorerPosition): boolean { return near(transitEntrances(world), position) }
