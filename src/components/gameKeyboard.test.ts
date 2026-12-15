import { describe, expect, it } from 'vitest'
import { isInterfaceTarget } from './gameKeyboard'

describe('controles de teclado', () => {
  it('respeta los controles de interfaz y permite jugar desde la escena', () => {
    const button = document.createElement('button')
    const child = document.createElement('span')
    button.appendChild(child)
    expect(isInterfaceTarget(child, 'Space')).toBe(true)
    expect(isInterfaceTarget(child, 'KeyW')).toBe(false)
    expect(isInterfaceTarget(document.createElement('input'), 'KeyW')).toBe(true)
    expect(isInterfaceTarget(document.createElement('canvas'), 'Space')).toBe(false)
    expect(isInterfaceTarget(document.body, 'Space')).toBe(false)
  })
})
