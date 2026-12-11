import { taxiStopsForWorld } from './neonTaxi'
import type { ExplorerPosition, RoomId } from './roomMovement'
export function missionEntrances(world: RoomId): ExplorerPosition[] {
  return [[-3.5, 0, 6], ...taxiStopsForWorld(world).map(({ position }) => [position[0] + 4, 0, position[2]] as ExplorerPosition)]
}
export function missionEntranceAt(world: RoomId, position: ExplorerPosition): boolean {
  return missionEntrances(world).some(([x, , z]) => Math.hypot(position[0] - x, position[2] - z) < 1.15)
}
