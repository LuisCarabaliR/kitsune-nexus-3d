import { describe, expect, it } from 'vitest'
import { nextWorld, transitEntrances, transitEntranceAt } from './missionEntrance'
import { shouldStartCoreMission } from './roomCore'

describe('portales entre nexos', () => {
  it('conecta Ciudad Neón, Santuario y Hangar en orden circular', () => {
    expect(nextWorld('neon')).toBe('wind')
    expect(nextWorld('wind')).toBe('mecha')
    expect(nextWorld('mecha')).toBe('neon')
  })
  it('reserva la misión al acceso central y usa las paradas para viajar', () => {
    for (const world of ['neon', 'wind', 'mecha'] as const) {
      expect(shouldStartCoreMission(world, [0, 0, 2], 'idle')).toBe(true)
      expect(transitEntrances(world, [1, 2]).length).toBeGreaterThan(0)
      for (const entrance of transitEntrances(world, [1, 2])) {
        expect(transitEntranceAt(world, entrance, [1, 2])).toBe(true)
        expect(shouldStartCoreMission(world, entrance, 'idle')).toBe(false)
      }
    }
  })
})
