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
