import type { MovementVector } from './roomMovement'

/** Convert screen-relative input to horizontal world movement. */
export function movementRelativeToCamera(input: MovementVector, cameraOffsetX: number, cameraOffsetZ: number): MovementVector {
  const distance = Math.hypot(cameraOffsetX, cameraOffsetZ)
  const backX = distance > 0.0001 ? cameraOffsetX / distance : 0
  const backZ = distance > 0.0001 ? cameraOffsetZ / distance : 1
  return [input[0] * backZ + input[2] * backX, 0, -input[0] * backX + input[2] * backZ]
}
