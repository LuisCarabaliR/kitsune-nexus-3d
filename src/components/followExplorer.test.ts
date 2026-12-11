import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { followExplorer } from './followExplorer'

describe('seguimiento de cámara', () => {
  it('centra al personaje conservando el ángulo y la distancia elegidos', () => {
    const target = new Vector3(0, 0.35, 1)
    const camera = new Vector3(4, 5, 10)
    const offset = camera.clone().sub(target)
    followExplorer(camera, target, new Vector3(2, 1.35, 4))
    expect(target.toArray()).toEqual([2, 1.35, 4])
    expect(camera.clone().sub(target).toArray()).toEqual(offset.toArray())
  })
})
