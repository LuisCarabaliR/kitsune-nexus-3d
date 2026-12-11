import { useEffect, useRef } from 'react'
import type { Camera } from 'three'
import type { OrbitControls } from 'three-stdlib'
import { beginFollowTurn, rotateCameraBehind, type FollowTurn } from './followTurn'
import { movementRelativeToCamera } from './cameraMovement'
import type { MovementVector } from './roomMovement'

export function useFollowTurn(controls: OrbitControls | null) {
  const dragging = useRef(false)
  const moving = useRef(false)
  const locked = useRef<FollowTurn | null>(null)
  useEffect(() => {
    if (!controls) return
    const start = () => { dragging.current = true; locked.current = null }
    const end = () => { dragging.current = false }
    controls.addEventListener('start', start)
    controls.addEventListener('end', end)
    return () => { controls.removeEventListener('start', start); controls.removeEventListener('end', end) }
  }, [controls])

  return (input: MovementVector, camera: Camera, targetX: number, targetZ: number, heading: number, delta: number): MovementVector => {
    const hasInput = Boolean(input[0] || input[2])
    const x = camera.position.x - targetX, z = camera.position.z - targetZ
    if (!hasInput) locked.current = null
    else if (!moving.current && !dragging.current) locked.current = beginFollowTurn(input, x, z, heading)
    moving.current = hasInput
    const turn = locked.current
    if (turn && !dragging.current && hasInput) {
      const [nextX, nextZ] = rotateCameraBehind(x, z, turn.backX, turn.backZ, delta)
      camera.position.x = targetX + nextX
      camera.position.z = targetZ + nextZ
      return movementRelativeToCamera(input, turn.backX, turn.backZ)
    }
    return movementRelativeToCamera(input, x, z)
  }
}
