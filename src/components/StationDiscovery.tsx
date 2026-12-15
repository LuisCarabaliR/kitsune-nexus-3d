import { Sparkles, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { Group } from 'three'
import type { Station } from '../data/stations'
import { useReducedMotion } from './motionPreference'
import { toggleDiscovery } from './stationDiscoveryState'

const descriptions = {
  neon: { title: 'RUTA LUMÍNICA', instruction: 'CLIC PARA ILUMINAR LA RUTA', active: 'RUTA ACTIVADA · SIGUE LA LUZ HACIA EL NÚCLEO' },
  wind: { title: 'ESCULTURA DEL VIENTO', instruction: 'CLIC PARA ACTIVAR EL VIENTO', active: 'ESCULTURA ACTIVA · EL VIENTO CONECTA EL SANTUARIO' },
  mecha: { title: 'MÓDULO DE ENSAMBLAJE', instruction: 'CLIC PARA ENSAMBLAR', active: 'ENSAMBLAJE ACTIVO · CLIC PARA PAUSAR O CONTINUAR' },
} as const

export function StationDiscovery({ station }: { station: Station }) {
  const [{ activated, paused }, setDiscovery] = useState({ activated: false, paused: false })
  const progress = useRef(0)
  const assembly = useRef<Group>(null)
  const sculpture = useRef<Group>(null)
  const reduced = useReducedMotion()
  const text = descriptions[station.id]
  useFrame((_, delta) => {
    if (station.id === 'mecha' && activated && !paused) progress.current = Math.min(1, progress.current + delta * (reduced ? 2 : 0.35))
    if (assembly.current) assembly.current.position.y = (1 - progress.current) * 2.1
    if (sculpture.current && activated && !reduced) sculpture.current.rotation.y += delta * 0.8
  })
  const interact = () => setDiscovery((state) => toggleDiscovery(state, station.id))
  return <group position={[6, -1.2, -5]} onClick={(event) => { event.stopPropagation(); interact() }}>
    <mesh><cylinderGeometry args={[1.5, 1.65, 0.25, 32]} /><meshStandardMaterial color="#27374b" metalness={0.75} roughness={0.35} /></mesh>
    <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.15, 1.28, 32]} /><meshBasicMaterial color={activated ? station.theme.secondary : '#6d7890'} /></mesh>
    {station.id === 'neon' && <group>{[0, 1, 2, 3].map((index) => <mesh key={index} position={[-index * 1.4, 0.12, -index * 0.85]}><boxGeometry args={[1.15, 0.1, 0.18]} /><meshStandardMaterial color={activated ? '#79f9ff' : '#24344b'} emissive={activated ? '#13d7ff' : '#000000'} emissiveIntensity={2} /></mesh>)}</group>}
    {station.id === 'wind' && <group ref={sculpture} position={[0, 1.1, 0]}><mesh><octahedronGeometry args={[0.55, 0]} /><meshStandardMaterial color="#ffe5aa" emissive={activated ? '#ffc34e' : '#50402a'} emissiveIntensity={1.3} /></mesh><mesh rotation={[Math.PI / 2, 0.3, 0]}><torusGeometry args={[1, 0.06, 10, 48]} /><meshBasicMaterial color="#ffe090" /></mesh>{activated && !reduced && <Sparkles count={45} scale={[3, 3, 3]} size={3} speed={0.4} color="#ffd47a" />}</group>}
    {station.id === 'mecha' && <group><mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.65, 0.8, 0.8, 8]} /><meshStandardMaterial color="#677789" metalness={0.9} roughness={0.3} /></mesh><group ref={assembly} position={[0, 2.1, 0]}><mesh position={[0, 1.1, 0]}><octahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color="#ffbd71" metalness={0.8} roughness={0.25} emissive="#6f2f08" /></mesh></group></group>}
    <Text position={[0, 3.65, 0]} maxWidth={7} fontSize={0.25} color="#ffffff" anchorX="center" textAlign="center">{text.title}</Text>
    <Text position={[0, 3.25, 0]} maxWidth={7} fontSize={0.16} color="#dcfaff" anchorX="center" textAlign="center">{activated ? (paused && station.id === 'mecha' ? 'ENSAMBLAJE PAUSADO · CLIC PARA CONTINUAR' : text.active) : text.instruction}</Text>
  </group>
}
