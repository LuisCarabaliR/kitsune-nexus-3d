import { describe, expect, it } from 'vitest'
import { transitEntrances, transitEntranceAt } from './missionEntrance'
import { taxiStopsForWorld } from './neonTaxi'
describe('acceso al lobby del aerotaxi', () => {
  for (const world of ['neon', 'wind', 'mecha'] as const) {
    it(`oculta portales hasta llegar a una parada de ${world}`, () => {
      const stops = taxiStopsForWorld(world)
      expect(transitEntrances(world, [])).toEqual([])
      expect(transitEntrances(world, [0])).toEqual([])
      const arrivalPortal = [stops[1].position[0] + 4, 0, stops[1].position[2]] as [number, number, number]
      expect(transitEntranceAt(world, arrivalPortal, [])).toBe(false)
      expect(transitEntranceAt(world, arrivalPortal, [1])).toBe(true)
    })
  }
})
