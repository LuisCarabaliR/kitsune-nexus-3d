import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { describe, expect, it, vi } from 'vitest'

vi.mock('./introMusic', () => ({ startIntroMusic: vi.fn() }))
import { startIntroMusic } from './introMusic'
import { Intro } from './Intro'

describe('música de portada', () => {
  it('permite activar y silenciar la melodía', async () => {
    const stop = vi.fn()
    vi.mocked(startIntroMusic).mockResolvedValueOnce(stop)
    render(<Intro onEnter={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Activar música/i }))
    fireEvent.click(await screen.findByRole('button', { name: /Silenciar música/i }))
    expect(stop).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: /Activar música/i })).toBeInTheDocument()
  })
  it('detiene la música al salir de la portada', async () => {
    const stop = vi.fn()
    vi.mocked(startIntroMusic).mockResolvedValueOnce(stop)
    const { unmount } = render(<Intro onEnter={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Activar música/i }))
    await screen.findByRole('button', { name: /Silenciar música/i })
    unmount()
    expect(stop).toHaveBeenCalledOnce()
  })
})
