import { describe, it, expect } from 'vitest'
import { moveRoomExplorer } from './roomMovement'
import { taxiStopsForWorld } from './neonTaxi'

describe('mundos amplios y accesibles', () => {
  for (const world of ['wind', 'mecha'] as const) {
    it(`permite explorar ${world} más allá de los límites anteriores`, () => {
      expect(moveRoomExplorer(world, [20, 0, -25], [1, 0, 0], 2)).toEqual([22, 0, -25])
      expect(moveRoomExplorer(world, [39, 0, 0], [1, 0, 0], 3)).toEqual([40, 0, 0])
      const stops = taxiStopsForWorld(world)
      expect(stops[1].position[0]).toBeLessThan(-20)
      expect(Math.hypot(stops[1].arrival[0], stops[1].arrival[2])).toBeLessThan(55)
    })
  }
})
