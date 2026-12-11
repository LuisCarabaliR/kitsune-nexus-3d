import type { Vector3 } from 'three'

/** Move the orbit target to Lumi without changing the chosen camera angle or zoom. */
export function followExplorer(cameraPosition: Vector3, target: Vector3, destination: Vector3) {
  cameraPosition.x += destination.x - target.x
  cameraPosition.y += destination.y - target.y
  cameraPosition.z += destination.z - target.z
  target.copy(destination)
}
