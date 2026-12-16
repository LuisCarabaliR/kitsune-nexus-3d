import { describe, it, expect } from 'vitest'
import { shouldStartCoreMission, returnPortalPosition } from './roomCore'
import { moveRoomExplorer } from './roomMovement'
describe('núcleo central del Santuario y Hangar', () => {
  it('inicia al acercarse al núcleo solo si la misión está pendiente', () => {
    expect(shouldStartCoreMission('wind', [0, 0, 2], 'idle')).toBe(true)
    expect(shouldStartCoreMission('mecha', [0, 0, 2], 'idle')).toBe(true)
    expect(shouldStartCoreMission('wind', [0, 0, 2], 'active')).toBe(false)
    expect(shouldStartCoreMission('neon', [0, 0, 2], 'idle')).toBe(true)
    expect(shouldStartCoreMission('wind', [0, 0, 4.4], 'idle')).toBe(false)
  })
  it('permite alcanzar el núcleo de Neón incluso con colisiones activas', () => {
    const position = moveRoomExplorer('neon', [0, 0, 4.4], [0, 0, -1], 3)
    expect(shouldStartCoreMission('neon', position, 'idle')).toBe(true)
  })
  it('aleja el regreso de la zona central en los dos mundos', () => {
    expect(returnPortalPosition('wind')).toEqual([0, 0, 15])
    expect(returnPortalPosition('mecha')).toEqual([0, 0, 15])
    expect(returnPortalPosition('neon')).toEqual([0, 0, 8])
  })
})
