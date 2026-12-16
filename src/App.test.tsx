import { act, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./components/NexusScene', () => ({
  NexusScene: ({ onSelect, onActivateCore, onReturnToNexus, onMissionAnswer, onActivateRelic }: { onSelect: (id: string) => void, onActivateCore?: (id: 'mecha') => void, onReturnToNexus?: () => void, onMissionAnswer?: (option: number) => void, onActivateRelic?: (id: number) => void }) => (
    <div>
      <button type="button" onClick={() => onSelect('mecha')}>Escena del Nexus</button>
      <button type="button" onClick={() => onActivateCore?.('mecha')}>Activar núcleo desde escena</button>
      <button type="button" onClick={() => onReturnToNexus?.()}>Portal de regreso 3D</button>
      <button type="button" onClick={() => onMissionAnswer?.(1)}>Puerta de respuesta errónea</button>
      <button type="button" onClick={() => onActivateRelic?.(0)}>Fragmento de escena 1</button>
      <button type="button" onClick={() => onActivateRelic?.(1)}>Fragmento de escena 2</button>
      <button type="button" onClick={() => onActivateRelic?.(2)}>Fragmento de escena 3</button>
    </div>
  ),
}))

import EntryApp, { Game as App } from './App'

describe('App', () => {
  beforeEach(() => window.localStorage.clear())
  it('shows the original entry screen and opens the game', async () => {
    render(<EntryApp />)
    expect(screen.getByRole('button', { name: /Activar música/i })).toBeInTheDocument()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Abrir el Nexus/i })) })
    expect(screen.getByRole('region', { name: /Exploración 3D/i })).toBeInTheDocument()
  })
  it('retains activated cores after reloading the application', () => {
    const first = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Ciudad Neón/i }))
    first.unmount()
    render(<App />)
    expect(screen.getByText(/Núcleos estabilizados: 1\/3/i)).toBeInTheDocument()
    expect(screen.getByText(/Shift · correr/i)).toBeInTheDocument()
  })
  it('allows reduced-motion preference to be selected and retained', () => {
    window.localStorage.removeItem('kitsune-reduced-motion')
    render(<App />)
    const toggle = screen.getByRole('checkbox', { name: /Reducir efectos de movimiento/i })
    fireEvent.click(toggle)
    expect(toggle).toBeChecked()
    expect(window.localStorage.getItem('kitsune-reduced-motion')).toBe('true')
    fireEvent.click(toggle)
    expect(toggle).not.toBeChecked()
    window.localStorage.removeItem('kitsune-reduced-motion')
  })
  it('unlocks and completes the final challenge using the exterior core shortcuts', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Ciudad Neón/i }))
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Santuario del Viento/i }))
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Hangar Mecha/i }))
    fireEvent.click(screen.getByRole('button', { name: /Iniciar desafío central/i }))
    for (let index = 0; index < 4; index += 1) fireEvent.click(screen.getByRole('button', { name: /Completar objetivo actual/i }))
    expect(screen.getByText(/Lumi sincronizó el núcleo central/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Misión cumplida/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Regresar a la plaza/i }))
    expect(screen.getByText(/Lumi sincronizó el núcleo central/i)).toBeInTheDocument()
    expect(screen.getByText(/Núcleos estabilizados: 3\/3/i)).toBeInTheDocument()
  })
  it('explains the final quiz answers and allows a retry without losing activated cores', () => {
    render(<App />)
    for (const station of ['Ciudad Neón', 'Santuario del Viento', 'Hangar Mecha']) fireEvent.click(screen.getByRole('button', { name: `Activar núcleo de ${station}` }))
    fireEvent.click(screen.getByRole('button', { name: /Iniciar desafío central/i }))
    for (let index = 0; index < 4; index += 1) fireEvent.click(screen.getByRole('button', { name: /Completar objetivo actual/i }))
    fireEvent.click(screen.getByRole('button', { name: /Iniciar quiz final opcional/i }))
    for (const option of ['Emissive', 'Niebla atmosférica', 'Metalness y roughness', 'Etiquetas y señales textuales']) fireEvent.click(screen.getByRole('button', { name: option }))
    expect(screen.getByText(/Resultado: 4\/4/i)).toBeInTheDocument()
    expect(screen.getByText(/Las etiquetas y señales textuales complementan/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar quiz/i }))
    expect(screen.getByText(/Pregunta 1 de 4/i)).toBeInTheDocument()
    expect(screen.getByText(/Núcleos estabilizados: 3\/3/i)).toBeInTheDocument()
  })
  it('shows the three station names and a selected station panel', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: /^Ciudad Neón Metrópolis de luz$/i })).toBeInTheDocument()
    expect(screen.getByText('Santuario del Viento')).toBeInTheDocument()
    expect(screen.getByText('Hangar Mecha')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ciudad Neón' })).toBeInTheDocument()
  })

  it('enters the selected room and returns to the Nexus', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Ciudad Neón/i }))
    fireEvent.click(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i }))
    expect(screen.getByRole('heading', { name: /Sala: Ciudad Neón/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Volver al Nexus/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Volver al Nexus/i }))
    expect(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i })).toBeInTheDocument()
  })
  it('offers an optional replay when visiting an already activated core', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Ciudad Neón/i }))
    fireEvent.click(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i }))
    expect(screen.getByRole('button', { name: /Repetir misión 3D/i })).toBeInTheDocument()
    expect(screen.getByText(/Shift · correr/i)).toBeInTheDocument()
  })

  it('shows the explorer profile with skills and project links', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: /Archivo del Explorador/i })).toBeInTheDocument()
    expect(screen.getByText(/Luis Carabalí Rivera/i)).toBeInTheDocument()
    expect(screen.getByText(/Backend & Fullstack/i)).toBeInTheDocument()
    expect(screen.queryByText(/WhatsApp/i)).not.toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ver repositorio/i })).toHaveAttribute('href', expect.stringContaining('github.com'))
  })

  it('shows mission progress and unlocks a portal after its core is activated', () => {
    render(<App />)

    expect(screen.getByText(/Núcleos estabilizados: 0\/3/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo de Ciudad Neón/i }))
    expect(screen.getByText(/Núcleos estabilizados: 1\/3/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i })).toBeEnabled()
  })

  it('unlocks the educational capsule after activating a fragment', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i }))
    fireEvent.click(screen.getByRole('button', { name: /Activar misión 3D/i }))
    fireEvent.click(screen.getByRole('button', { name: /Fragmento de escena 1/i }))
    expect(screen.getByText(/Emissive aporta color propio al material/i)).toBeInTheDocument()
  })

  it('shows the remaining objectives after completing a station and returning to the plaza', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Entrar a Ciudad Neón/i }))
    fireEvent.click(screen.getByRole('button', { name: /Activar misión 3D/i }))
    for (let index = 1; index <= 3; index += 1) fireEvent.click(screen.getByRole('button', { name: `Fragmento de escena ${index}` }))
    fireEvent.click(screen.getByRole('button', { name: /Emissive/i }))
    fireEvent.click(screen.getByRole('button', { name: /Volver al Nexus/i }))
    expect(screen.getByText(/Núcleos estabilizados: 1\/3/i)).toBeInTheDocument()
    expect(screen.getByText(/Objetivo: activa los núcleos pendientes.*Santuario del Viento, Hangar Mecha/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Núcleo de Ciudad Neón activo/i })).toBeDisabled()
  })

  it('passes mission state and the activation callback to the 3D scene', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Activar núcleo desde escena/i }))
    expect(screen.getByText(/Núcleos estabilizados: 1\/3/i)).toBeInTheDocument()
  })

  it('enters any portal directly from the Nexus scene without activating its core', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Escena del Nexus/i }))
    expect(screen.getByRole('heading', { name: /Sala: Hangar Mecha/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Activar misión 3D/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Volver al Nexus/i })).toBeInTheDocument()
  })

  it('returns to the Nexus from the 3D return portal', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Escena del Nexus/i }))
    expect(screen.getByRole('heading', { name: /Sala: Hangar Mecha/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Portal de regreso 3D/i }))

    expect(screen.getByRole('button', { name: /Entrar a Hangar Mecha/i })).toBeInTheDocument()
  })

  it('turns two wrong mission answers into a visible void failure', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Escena del Nexus/i }))
    fireEvent.click(screen.getByRole('button', { name: /Activar misión 3D/i }))
    fireEvent.click(screen.getByRole('button', { name: /Fragmento de escena 1/i }))
    fireEvent.click(screen.getByRole('button', { name: /Fragmento de escena 2/i }))
    fireEvent.click(screen.getByRole('button', { name: /Fragmento de escena 3/i }))
    fireEvent.click(screen.getByRole('button', { name: /Puerta de respuesta errónea/i }))
    expect(screen.getByText(/Fallas de estabilidad: 1\/2/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Puerta de respuesta errónea/i }))

    expect(screen.getByText(/Misión perdida · Lumi cayó en la grieta dimensional/i)).toBeInTheDocument()
  })
})
