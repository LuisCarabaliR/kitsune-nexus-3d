import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { describe, expect, it, vi } from 'vitest'
import { SceneErrorBoundary } from './SceneErrorBoundary'

describe('recuperación de escena', () => {
  it('permite regresar al Nexus cuando una escena falla', () => {
    const onReturn = vi.fn()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    function BrokenScene(): never { throw new Error('recurso no disponible') }
    render(<SceneErrorBoundary onReturn={onReturn}><BrokenScene /></SceneErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar la escena 3D')
    fireEvent.click(screen.getByRole('button', { name: 'Volver al Nexus' }))
    expect(onReturn).toHaveBeenCalledOnce()
    log.mockRestore()
  })
})
