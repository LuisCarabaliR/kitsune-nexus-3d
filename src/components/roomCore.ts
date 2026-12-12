import type { MissionPhase } from './nexusExploration'
import type { ExplorerPosition, RoomId } from './roomMovement'
export function shouldStartCoreMission(world: RoomId, position: ExplorerPosition, phase: MissionPhase): boolean {
  return world !== 'neon' && phase === 'idle' && Math.hypot(position[0], position[2]) < 2.2
}
export function returnPortalPosition(world: RoomId): ExplorerPosition { return [0, 0, world === 'neon' ? 8 : 15] }
