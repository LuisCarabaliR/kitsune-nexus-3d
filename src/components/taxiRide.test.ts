import { describe, expect, it } from 'vitest'
import { taxiRidePosition } from './neonTaxi'

describe('vuelo del aerotaxi', () => {
  it('takes off, travels visibly above the ground, and lands at the destination', () => {
    const from: [number, number, number] = [13, 0, 4]
    const to: [number, number, number] = [25, 0, -22]
    expect(taxiRidePosition(from, to, 0)).toEqual([13, 0, 4])
    const middle = taxiRidePosition(from, to, 0.5)
    expect(middle[0]).toBeCloseTo(19)
    expect(middle[1]).toBeGreaterThan(3)
    expect(taxiRidePosition(from, to, 1)[2]).toBeCloseTo(-22)
    expect(taxiRidePosition(from, to, 1)[1]).toBeCloseTo(0)
  })
})
