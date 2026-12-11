import { describe, it, expect } from 'vitest'
import { beginFollowTurn, rotateCameraBehind } from './followTurn'

describe('camera follows Lumi from the front', () => {
  it('locks forward toward a camera in front of Lumi', () => {
    const turn = beginFollowTurn([0, 0, -1], 0, 10, 0)
    expect(turn).not.toBeNull()
    expect(turn?.backZ).toBe(-1)
  })
  it('does not reverse the normal behind-camera view or sideways input', () => {
    expect(beginFollowTurn([0, 0, -1], 0, -10, 0)).toBeNull()
    expect(beginFollowTurn([1, 0, 0], 0, 10, 0)).toBeNull()
  })
  it('moves the camera behind without changing zoom, even for an exact half turn', () => {
    let position: [number, number] = [0, 10]
    for (let i = 0; i < 300; i++) position = rotateCameraBehind(position[0], position[1], 0, -1, 1 / 60)
    expect(position[1]).toBeLessThan(-9.9)
    expect(Math.hypot(...position)).toBeCloseTo(10)
  })
})
