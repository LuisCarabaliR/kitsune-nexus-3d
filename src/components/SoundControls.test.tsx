import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./gameAudio', () => ({
  enableGameAudio: vi.fn(async () => true), muteGameAudio: vi.fn(), setAudioWorld: vi.fn(), setGameVolume: vi.fn(),
}))
import { enableGameAudio, muteGameAudio, setAudioWorld, setGameVolume } from './gameAudio'
import { SoundControls } from './SoundControls'

describe('controles de sonido', () => {
  beforeEach(() => vi.clearAllMocks())
  it('activa, ajusta y silencia el sonido, cambiando el ambiente por estación', async () => {
    const { rerender } = render(<SoundControls mode="nexus" stationId="neon" />)
    expect(setAudioWorld).toHaveBeenCalledWith('nexus')
    fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }))
    expect(enableGameAudio).toHaveBeenCalledOnce()
    await screen.findByRole('button', { name: 'Silenciar sonido' })
    fireEvent.change(screen.getByRole('slider', { name: 'Volumen' }), { target: { value: '0.7' } })
    expect(setGameVolume).toHaveBeenCalledWith(0.7)
    rerender(<SoundControls mode="room" stationId="wind" />)
    expect(setAudioWorld).toHaveBeenLastCalledWith('wind')
    fireEvent.click(screen.getByRole('button', { name: 'Silenciar sonido' }))
    expect(muteGameAudio).toHaveBeenCalled()
  })
  it('explica cuando el navegador no puede iniciar audio', async () => {
    vi.mocked(enableGameAudio).mockResolvedValueOnce(false)
    render(<SoundControls mode="nexus" stationId="neon" />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No fue posible iniciar el audio'))
  })
  it('refleja el audio activado al entrar desde la portada', () => {
    const { rerender } = render(<SoundControls mode="nexus" stationId="neon" />)
    rerender(<SoundControls mode="nexus" stationId="neon" initiallyEnabled />)
    expect(screen.getByRole('button', { name: 'Silenciar sonido' })).toHaveAttribute('aria-pressed', 'true')
  })
})
