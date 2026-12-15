import { Text } from '@react-three/drei'
import { MotionFloat as Float } from './MotionFloat'
import { memo } from 'react'
import { taxiStopsForWorld } from './neonTaxi'
import type { RoomId } from './roomMovement'
export const TaxiStations = memo(function TaxiStations({ world }: { world: RoomId }) {
  const taxiStops = taxiStopsForWorld(world)
  return <group>
    {taxiStops.map((stop, index) => <group key={stop.name} position={[stop.position[0], -1.3, stop.position[2]]}>
      <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[3, 3, 0.14, 48]} /><meshStandardMaterial color="#172640" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.5, 2.65, 48]} /><meshBasicMaterial color="#4befff" /></mesh>
      <Float speed={1.3} floatIntensity={0.15} rotationIntensity={0.03}>
        <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.55, 2, 6, 20]} /><meshStandardMaterial attach="material" color="#356687" emissive="#123a58" metalness={0.85} roughness={0.25} /></mesh>
        <mesh position={[0, 1.05, 0]} scale={[1.15, 0.65, 0.75]}><sphereGeometry args={[0.75, 24, 14]} /><meshStandardMaterial color="#55dfff" emissive="#185fa6" metalness={0.8} roughness={0.15} /></mesh>
        {[-1, 1].map(side => <mesh key={side} position={[side * 1.1, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.36, 0.09, 10, 32]} /><meshBasicMaterial color="#ff4ce4" /></mesh>)}
      </Float>
      <Text position={[0, 2.35, 0]} fontSize={0.3} color="#b4faff" anchorX="center">{`AEROTAXI · ${stop.name}`}</Text>
      <Text position={[0, 1.95, 0]} fontSize={0.17} color="#ffffff" anchorX="center">{`SUBIR CON E → ${taxiStops[(index + 1) % taxiStops.length].name}`}</Text>
      <pointLight position={[0, 2, 0]} color="#4ae8ff" intensity={12} distance={9} />
    </group>)}
  </group>
})
export function NeonDistrict() {
  return <group>
    {[-1, 1].map(side => <group key={side} position={[side * 25, -1.35, -30]}>
      <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[8, 8, 0.16, 64]} /><meshStandardMaterial color={side > 0 ? '#122640' : '#251a42'} metalness={0.65} roughness={0.38} /></mesh>
      <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[7.5, 7.6, 64]} /><meshBasicMaterial color={side > 0 ? '#31e6ff' : '#ec5fff'} /></mesh>
      <Text position={[0, 3, -6]} fontSize={0.65} color="#e8faff" anchorX="center">{side > 0 ? 'AVENIDA NEÓN' : 'MIRADOR ESTELAR'}</Text>
      {[-1, 0, 1].map(i => <group key={i} position={[i * 5, 0, -8]}><mesh position={[0, 4, 0]}><boxGeometry args={[3.3, 8, 3]} /><meshStandardMaterial color="#131f39" metalness={0.75} roughness={0.3} /></mesh>{[1, 2, 3, 4, 5, 6].map(j => <mesh key={j} position={[0, j, 1.51]}><boxGeometry args={[2.8, 0.07, 0.02]} /><meshBasicMaterial color={side > 0 ? '#27cfff' : '#f75dde'} /></mesh>)}</group>)}
      {side < 0 && <mesh position={[0, 4, -3]}><torusGeometry args={[2.2, 0.08, 12, 64]} /><meshBasicMaterial color="#ce8dff" /></mesh>}
    </group>)}
  </group>
}
