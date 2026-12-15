import { describe, expect, it } from 'vitest'
import { toggleDiscovery } from './stationDiscoveryState'

describe('interacciones de estación', () => {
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
