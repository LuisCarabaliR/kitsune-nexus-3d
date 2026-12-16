import { afterEach, describe, expect, it, vi } from 'vitest'

describe('sonidos del juego', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
  it('reproduce pasos al activar el audio y deja de crearlos al silenciar', async () => {
    const startedSources = vi.fn()
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
    const node = () => ({ connect: vi.fn((target: unknown) => target), disconnect: vi.fn() })
    class FakeAudioContext {
      state = 'running'
      currentTime = 0
      sampleRate = 32
      destination = {}
      resume = vi.fn(async () => {})
      createGain() { return { ...node(), gain: param() } }
      createOscillator() { return { ...node(), type: '', frequency: param(), start: startedSources, stop: vi.fn(), onended: null } }
      createBufferSource() { return { ...node(), buffer: null, loop: false, start: startedSources, stop: vi.fn(), onended: null } }
      createBuffer() { return { getChannelData: () => new Float32Array(64) } }
      createBiquadFilter() { return { ...node(), type: '', frequency: param() } }
    }
    vi.stubGlobal('AudioContext', FakeAudioContext)
    const audio = await import('./gameAudio')
    expect(await audio.enableGameAudio()).toBe(true)
    const before = startedSources.mock.calls.length
    audio.playGameCue('step')
    expect(startedSources.mock.calls.length).toBe(before + 2)
    audio.muteGameAudio()
    audio.playGameCue('step')
    expect(startedSources.mock.calls.length).toBe(before + 2)
  })
})
