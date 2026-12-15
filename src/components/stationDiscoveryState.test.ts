import { describe, expect, it } from 'vitest'
import { nearDiscovery, toggleDiscovery } from './stationDiscoveryState'

describe('interacciones de estación', () => {
  it('detecta la cercanía para activar la interacción con E', () => {
    expect(nearDiscovery([6, 0, -5])).toBe(true)
    expect(nearDiscovery([0, 0, 0])).toBe(false)
  })
  it('activa y desactiva las experiencias de luz y viento', () => {
    for (const station of ['neon', 'wind'] as const) {
      const active = toggleDiscovery({ activated: false, paused: false }, station)
      expect(active.activated).toBe(true)
      expect(toggleDiscovery(active, station).activated).toBe(false)
    }
  })
  it('permite pausar y reanudar el ensamblaje sin perder la activación', () => {
    const active = toggleDiscovery({ activated: false, paused: false }, 'mecha')
    const paused = toggleDiscovery(active, 'mecha')
    expect(paused).toEqual({ activated: true, paused: true })
    expect(toggleDiscovery(paused, 'mecha')).toEqual({ activated: true, paused: false })
  })
})
