import type { ExplorerPosition } from './roomMovement'
export const taxiStops: { name: string; position: ExplorerPosition; arrival: ExplorerPosition }[] = [
  { name: 'PLAZA NEXUS', position: [13, 0, 4], arrival: [13, 0, 7] },
  { name: 'AVENIDA NEÓN', position: [25, 0, -25], arrival: [25, 0, -22] },
  { name: 'MIRADOR ESTELAR', position: [-25, 0, -25], arrival: [-25, 0, -22] },
]
export function taxiDestination(position: ExplorerPosition): ExplorerPosition | null {
  const index = taxiStops.findIndex((stop) => Math.hypot(position[0] - stop.position[0], position[2] - stop.position[2]) < 3.8)
  return index < 0 ? null : taxiStops[(index + 1) % taxiStops.length].arrival
}

/** Ruta suave con despegue y aterrizaje; altura relativa al suelo. */
export function taxiRidePosition(from: ExplorerPosition, to: ExplorerPosition, progress: number): ExplorerPosition {
  const t = Math.max(0, Math.min(1, progress))
  const smooth = t * t * (3 - 2 * t)
  return [from[0] + (to[0] - from[0]) * smooth, Math.sin(Math.PI * t) * 5, from[2] + (to[2] - from[2]) * smooth]
}
