import { describe, it, expect } from 'vitest'
import { taxiDestination, taxiStops } from './neonTaxi'
import { moveRoomExplorer } from './roomMovement'

describe('Ciudad Neón y su aerotaxi', () => {
  it('connects all three stops and ignores locations outside the stations', () => {
    expect(taxiDestination(taxiStops[0].position)).toEqual(taxiStops[1].arrival)
    expect(taxiDestination(taxiStops[1].position)).toEqual(taxiStops[2].arrival)
    expect(taxiDestination(taxiStops[2].position)).toEqual(taxiStops[0].arrival)
    expect(taxiDestination([0, 0, 0])).toBeNull()
  })
  it('allows walking to the new districts while other worlds retain their bounds', () => {
    expect(moveRoomExplorer('neon', [20, 0, -25], [1, 0, 0], 2)).toEqual([22, 0, -25])
    expect(moveRoomExplorer('wind', [18, 0, 0], [1, 0, 0], 2)).toEqual([18, 0, 0])
  })
})
