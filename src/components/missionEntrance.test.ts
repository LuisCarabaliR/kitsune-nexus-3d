import { describe, expect, it } from 'vitest'
import { missionEntranceAt, missionEntrances } from './missionEntrance'
describe('accesos físicos a la prueba', () => {
  for (const world of ['neon', 'wind', 'mecha'] as const) {
    it(`detecta solo el acceso central de ${world}`, () => {
      const entrances = missionEntrances(world)
      expect(entrances.length).toBe(1)
      entrances.forEach((entry) => expect(missionEntranceAt(world, entry)).toBe(true))
      expect(missionEntranceAt(world, [0, 0, 4.4])).toBe(false)
    })
  }
})
