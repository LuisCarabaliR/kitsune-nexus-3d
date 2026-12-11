import type { MovementVector } from './roomMovement'

export type FollowTurn = { backX: number; backZ: number }

// Only reverse forward when the camera is actually in front of Lumi.
export function beginFollowTurn(input: MovementVector, offsetX: number, offsetZ: number, heading: number): FollowTurn | null {
  const length = Math.hypot(offsetX, offsetZ)
  if (length < 0.001 || input[2] >= 0 || Math.abs(input[0]) > 0.01) return null
  const x = offsetX / length, z = offsetZ / length
  if (x * Math.sin(heading) + z * Math.cos(heading) < 0.5) return null
  return { backX: -x, backZ: -z }
}

export function rotateCameraBehind(x: number, z: number, backX: number, backZ: number, delta: number): [number, number] {
  const radius = Math.hypot(x, z)
  if (radius < 0.001) return [x, z]
  const current = Math.atan2(x, z)
  const desired = Math.atan2(backX, backZ)
  const angle = current + Math.atan2(Math.sin(desired - current), Math.cos(desired - current)) * (1 - Math.exp(-3 * Math.min(delta, 0.1)))
  return [Math.sin(angle) * radius, Math.cos(angle) * radius]
}
