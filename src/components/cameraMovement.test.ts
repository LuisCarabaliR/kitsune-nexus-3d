import { describe, expect, it } from 'vitest'
import { movementRelativeToCamera } from './cameraMovement'

describe('camera-relative movement', () => {
  it('keeps forward and right aligned with the default camera', () => {
    expect(movementRelativeToCamera([0, 0, -1], 0, 10)).toEqual([0, 0, -1])
    expect(movementRelativeToCamera([1, 0, 0], 0, 10)).toEqual([1, 0, 0])
  })
  it('rotates movement with the camera and preserves diagonal speed', () => {
    expect(movementRelativeToCamera([0, 0, -1], 10, 0)[0]).toBeCloseTo(-1)
    expect(movementRelativeToCamera([1, 0, 0], 10, 0)[2]).toBeCloseTo(-1)
    const diagonal = movementRelativeToCamera([Math.SQRT1_2, 0, -Math.SQRT1_2], -5, 5)
    expect(Math.hypot(diagonal[0], diagonal[2])).toBeCloseTo(1)
  })
  it('handles a vertical camera without invalid values', () => {
    expect(movementRelativeToCamera([0, 0, -1], 0, 0)).toEqual([0, 0, -1])
  })
})
