import { describe, it, expect } from 'vitest'
import { shouldStartCoreMission, returnPortalPosition } from './roomCore'
describe('núcleo central del Santuario y Hangar', () => {
  it('inicia al acercarse al núcleo solo si la misión está pendiente', () => {
    expect(shouldStartCoreMission('wind', [0, 0, 2], 'idle')).toBe(true)
    expect(shouldStartCoreMission('mecha', [0, 0, 2], 'idle')).toBe(true)
    expect(shouldStartCoreMission('wind', [0, 0, 2], 'active')).toBe(false)
    expect(shouldStartCoreMission('neon', [0, 0, 2], 'idle')).toBe(false)
    expect(shouldStartCoreMission('wind', [0, 0, 4.4], 'idle')).toBe(false)
  })
  it('aleja el regreso de la zona central en los dos mundos', () => {
    expect(returnPortalPosition('wind')).toEqual([0, 0, 15])
    expect(returnPortalPosition('mecha')).toEqual([0, 0, 15])
    expect(returnPortalPosition('neon')).toEqual([0, 0, 8])
  })
})
