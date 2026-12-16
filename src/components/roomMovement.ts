export type MovementVector = [number, number, number]
export type ExplorerPosition = [number, number, number]
export type JumpState = { height: number, velocity: number }
export type DoubleJumpState = JumpState & { jumps: number }
export type RoomId = 'neon' | 'wind' | 'mecha'
export function canRunWithKeys(abilities: readonly RoomId[], keys: ReadonlySet<string>, direction: MovementVector): boolean {
  return abilities.includes('neon') && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && Boolean(direction[0] || direction[2])
}

const plazaLimit = 30
type CircleObstacle = { kind: 'circle'; x: number; z: number; radius: number }
type BoxObstacle = { kind: 'box'; x: number; z: number; halfX: number; halfZ: number }
type Obstacle = CircleObstacle | BoxObstacle
const circle = (x: number, z: number, radius: number): CircleObstacle => ({ kind: 'circle', x, z, radius })
const box = (x: number, z: number, halfX: number, halfZ: number): BoxObstacle => ({ kind: 'box', x, z, halfX, halfZ })
const plazaObstacles: Obstacle[] = [circle(0, 0, 1.55), ...Array.from({ length: 8 }, (_, index) => {
  const angle = index * Math.PI / 4
  return circle(Math.cos(angle) * 28, Math.sin(angle) * 28, 0.8)
}), circle(-10.5, -5.5, 0.8), circle(0, -12, 0.8), circle(10.5, -5.5, 0.8)]
const finalObstacles: Obstacle[] = [circle(0, -19, 1.35), ...Array.from({ length: 10 }, (_, index) => {
  const angle = index * Math.PI / 5
  return circle(Math.cos(angle) * 27, Math.sin(angle) * 27, 0.8)
})]
const commonRoom: Obstacle[] = [circle(0, 0, 1.55), circle(6, -5, 1.4)]
const roomObstacles: Record<RoomId, Obstacle[]> = {
  neon: [...commonRoom, circle(-9.18, -2.38, 2.1), circle(9.18, -2.38, 2.1),
    box(13, 4, 1.7, 0.9), box(25, -25, 1.7, 0.9), box(-25, -25, 1.7, 0.9),
    ...Array.from({ length: 9 }, (_, index) => box((index - 4) * 4.995, -18.9, 1.95, 2.1)),
    ...[-1, 1].flatMap((side) => [-1, 0, 1].map((index) => box(side * 25 + index * 5, -38, 1.9, 1.75)))],
  wind: [...commonRoom, circle(-17, 6.8, 2.2), circle(17, 6.8, 2.2), box(14, 8, 1.7, 0.9), box(-27, -25, 1.7, 0.9),
    ...[-1, 1].flatMap((side) => [circle(side * 22.95, -24.3, 1), circle(side * 24.3, 12.15, 1.4), circle(-27 + side * 5.5, -34, 0.8)])],
  mecha: [...commonRoom, circle(-17, -8.5, 2), circle(17, -8.5, 2), circle(0, -29.7, 3.8), box(14, 8, 1.7, 0.9), box(-27, -25, 1.7, 0.9),
    box(0, -17, 5.05, 1.3), ...[-1, 1].flatMap((side) => [circle(side * 25.65, -21.6, 0.9), box(side * 25.65, -16.2, 1.8, 1.35), circle(-27 + side * 5.5, -34, 0.8)])],
}

function penetration(x: number, z: number, obstacle: Obstacle): number {
  if (obstacle.kind === 'circle') return Math.max(0, obstacle.radius - Math.hypot(x - obstacle.x, z - obstacle.z))
  const dx = obstacle.halfX - Math.abs(x - obstacle.x)
  const dz = obstacle.halfZ - Math.abs(z - obstacle.z)
  return dx > 0 && dz > 0 ? Math.min(dx, dz) : 0
}

function canMove(fromX: number, fromZ: number, toX: number, toZ: number, obstacles: readonly Obstacle[]): boolean {
  return obstacles.every((obstacle) => {
    const before = penetration(fromX, fromZ, obstacle)
    const after = penetration(toX, toZ, obstacle)
    return after === 0 || (before > 0 && after < before)
  })
}

function moveWithCollisions(position: ExplorerPosition, direction: MovementVector, distance: number, obstacles: readonly Obstacle[], bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): ExplorerPosition {
  const dx = direction[0] * distance
  const dz = direction[2] * distance
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15))
  let x = position[0]
  let z = position[2]
  let blocked = false
  for (let step = 0; step < steps; step += 1) {
    const nextX = Math.max(bounds.minX, Math.min(bounds.maxX, x + dx / steps))
    const nextZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, z + dz / steps))
    if (canMove(x, z, nextX, nextZ, obstacles)) { x = nextX; z = nextZ }
    else {
      blocked = true
      if (canMove(x, z, nextX, z, obstacles)) x = nextX
      if (canMove(x, z, x, nextZ, obstacles)) z = nextZ
    }
  }
  if (!blocked) return [Math.max(bounds.minX, Math.min(bounds.maxX, position[0] + dx)), 0, Math.max(bounds.minZ, Math.min(bounds.maxZ, position[2] + dz))]
  return [x, 0, z]
}

export function movementFromKeys(keys: Set<string>): MovementVector {
  const rawX = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
  const rawZ = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
  const magnitude = Math.hypot(rawX, rawZ)
  const x = magnitude > 1 ? rawX / magnitude : rawX
  const z = magnitude > 1 ? rawZ / magnitude : rawZ

  return [x, 0, z]
}

export function smoothVelocity(current: MovementVector, direction: MovementVector, delta: number, maxSpeed = 2.8): MovementVector {
  const moving = Boolean(direction[0] || direction[2])
  const response = 1 - Math.exp(-delta * (moving ? 13 : 16))
  return [
    current[0] + (direction[0] * maxSpeed - current[0]) * response,
    0,
    current[2] + (direction[2] * maxSpeed - current[2]) * response,
  ]
}

export function smoothTurn(current: number, target: number, delta: number): number {
  const shortest = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + shortest * Math.min(1, delta * 10)
}

export function moveExplorer(position: ExplorerPosition, direction: MovementVector, distance: number, zone: 'plaza' | 'final' = 'plaza'): ExplorerPosition {
  return moveWithCollisions(position, direction, distance, zone === 'final' ? finalObstacles : plazaObstacles, { minX: -plazaLimit, maxX: plazaLimit, minZ: -plazaLimit, maxZ: plazaLimit })
}

export function moveRoomExplorer(room: RoomId, position: ExplorerPosition, direction: MovementVector, distance: number): ExplorerPosition {
  return moveWithCollisions(position, direction, distance, roomObstacles[room], { minX: -40, maxX: 40, minZ: -40, maxZ: 30 })
}

export function advanceJump(state: JumpState, jumpQueued: boolean, delta: number, boost = false): JumpState {
  const launchVelocity = jumpQueued && state.height === 0 ? (boost ? 6.2 : 4.6) : state.velocity
  const velocity = launchVelocity - 11 * delta
  const height = Math.max(0, state.height + velocity * delta)

  return height === 0 ? { height, velocity: 0 } : { height, velocity }
}

export function advanceDoubleJump(state: DoubleJumpState, jumpQueued: boolean, delta: number, unlocked: boolean): { state: DoubleJumpState, didDoubleJump: boolean } {
  const canJump = jumpQueued && (state.jumps === 0 || (unlocked && state.jumps === 1 && state.height > 0))
  const didDoubleJump = canJump && state.jumps === 1
  const jumps = canJump ? state.jumps + 1 : state.jumps
  const velocity = (canJump ? 4.6 : state.velocity) - 11 * delta
  const height = Math.max(0, state.height + velocity * delta)
  return { state: height === 0 ? { height: 0, velocity: 0, jumps: 0 } : { height, velocity, jumps }, didDoubleJump }
}

export function explorerWalkSwing(elapsedTime: number, moving: boolean): number {
  return moving ? Math.sin(elapsedTime * 5.2) * 0.18 : 0
}
