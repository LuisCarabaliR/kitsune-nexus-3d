import { describe, expect, it } from 'vitest'
import { advanceDoubleJump, advanceJump, canRunWithKeys, moveExplorer, moveRoomExplorer, smoothTurn, smoothVelocity } from './roomMovement'
import { taxiDestination, taxiStopsForWorld } from './neonTaxi'

describe('expanded Nexus movement', () => {
  it('enables sprint only after obtaining Neón and holding shift while moving', () => {
    const shift = new Set(['ShiftLeft', 'KeyW'])
    expect(canRunWithKeys([], shift, [0, 0, -1])).toBe(false)
    expect(canRunWithKeys(['neon'], shift, [0, 0, -1])).toBe(true)
    expect(canRunWithKeys(['neon'], new Set(['KeyW']), [0, 0, -1])).toBe(false)
    expect(canRunWithKeys(['neon'], shift, [0, 0, 0])).toBe(false)
  })
  it('allows one extra jump only when unlocked and restores jumps on landing', () => {
    const first = advanceDoubleJump({ height: 0, velocity: 0, jumps: 0 }, true, 0.05, true)
    const second = advanceDoubleJump(first.state, true, 0.05, true)
    expect(second.didDoubleJump).toBe(true)
    expect(advanceDoubleJump(second.state, true, 0.05, true).didDoubleJump).toBe(false)
    expect(advanceDoubleJump(first.state, true, 0.05, false).didDoubleJump).toBe(false)
    expect(advanceDoubleJump({ height: 0.01, velocity: -4, jumps: 2 }, false, 0.1, true).state.jumps).toBe(0)
  })
  it('launches a higher jump when the Mecha ability is unlocked', () => {
    const initial = { height: 0, velocity: 0 }
    expect(advanceJump(initial, true, 0.1, true).height).toBeGreaterThan(advanceJump(initial, true, 0.1).height)
  })
  it('allows Lumi to reach the outer districts while keeping her inside the map', () => {
    expect(moveExplorer([29, 0, 0], [1, 0, 0], 3)).toEqual([30, 0, 0])
  })

  it('keeps Lumi out of room structures while allowing a route around them', () => {
    expect(moveRoomExplorer('neon', [0, 0, 2], [0, 0, -1], 0.8)[2]).toBeGreaterThanOrEqual(1.55)
    expect(moveRoomExplorer('neon', [3, 0, 2], [1, 0, 0], 0.8)[0]).toBeCloseTo(3.8)
  })

  it('prevents crossing buildings even during a long movement and permits sliding along them', () => {
    const blocked = moveRoomExplorer('neon', [0, 0, -14], [0, 0, -1], 10)
    expect(blocked[2]).toBeGreaterThanOrEqual(-16.8)
    const sliding = moveRoomExplorer('neon', [0, 0, -16.7], [1, 0, -1], 1)
    expect(sliding[0]).toBeGreaterThan(0.5)
    expect(sliding[2]).toBeGreaterThanOrEqual(-16.8)
  })

  it('keeps station discoveries reachable and stops Lumi at the wind and mecha structures', () => {
    for (const room of ['wind', 'mecha'] as const) {
      const near = moveRoomExplorer(room, [6, 0, -2], [0, 0, -1], 4)
      expect(Math.hypot(near[0] - 6, near[2] + 5)).toBeGreaterThanOrEqual(1.4)
      expect(Math.hypot(near[0] - 6, near[2] + 5)).toBeLessThan(2)
    }
    const wind = moveRoomExplorer('wind', [24.3, 0, 15], [0, 0, -1], 5)
    expect(wind[2]).toBeGreaterThan(13.5)
    const mecha = moveRoomExplorer('mecha', [0, 0, -13], [0, 0, -1], 6)
    expect(mecha[2]).toBeGreaterThanOrEqual(-15.7)
  })

  it('uses different obstacles in the plaza and final arena', () => {
    expect(moveExplorer([0, 0, -16], [0, 0, -1], 5, 'final')[2]).toBeGreaterThan(-18)
    expect(moveExplorer([0, 0, -16], [0, 0, -1], 5, 'plaza')[2]).toBeLessThan(-20)
  })
  it('keeps the aerotaxi solid and reachable for boarding', () => {
    for (const room of ['neon', 'wind', 'mecha'] as const) {
      const stop = taxiStopsForWorld(room)[0].position
      const approach = moveRoomExplorer(room, [stop[0], 0, stop[2] + 3], [0, 0, -1], 4)
      expect(approach[2]).toBeGreaterThanOrEqual(stop[2] + 0.9)
      expect(taxiDestination(approach, room)).not.toBeNull()
    }
  })

  it('eases velocity and rotation instead of snapping to an input direction', () => {
    const velocity = smoothVelocity([0, 0, 0], [1, 0, 0], 0.05)
    expect(velocity[0]).toBeGreaterThan(0)
    expect(velocity[0]).toBeLessThan(2.8)
    expect(smoothTurn(0, Math.PI, 0.05)).toBeGreaterThan(0)
    expect(smoothTurn(0, Math.PI, 0.05)).toBeLessThan(Math.PI)
  })

  it('brakes quickly after the explorer releases the movement key', () => {
    const stopped = smoothVelocity([2.8, 0, 0], [0, 0, 0], 0.12)

    expect(stopped[0]).toBeLessThan(0.5)
  })
})
