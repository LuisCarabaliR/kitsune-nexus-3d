import { describe, it, expect } from 'vitest'
import { taxiDestination, taxiStopsForWorld } from './neonTaxi'

describe('aerotaxis de los tres mundos', () => {
  for (const world of ['neon', 'wind', 'mecha'] as const) {
    it(`conecta cada estación de ${world} con la siguiente y permite regresar`, () => {
      const stops = taxiStopsForWorld(world)
      expect(stops.length).toBeGreaterThanOrEqual(2)
      stops.forEach((stop, index) => expect(taxiDestination(stop.position, world)).toEqual(stops[(index + 1) % stops.length].arrival))
      expect(taxiDestination([0, 0, 0], world)).toBeNull()
    })
  }
})
