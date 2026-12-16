import { Sparkles, Stars, Text } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { NexusExplorer } from './NexusExplorer'
import { useReducedMotion } from './motionPreference'

type Props = { step: number, complete: boolean, onAction: (index: number) => void, onReturn: () => void }
const markers = [
  { x: -7, z: 5, label: '1 · CORRE CON SHIFT', color: '#ff43cc' },
  { x: 5, z: 0, label: '2 · PULSO CON Q', color: '#70ffe2' },
  { x: -4, z: -9, label: '3 · DOBLE SALTO', color: '#ffba59' },
  { x: 0, z: -19, label: '4 · SINCRONIZA CON E', color: '#c8a0ff' },
]

function VictoryEffect() {
  const rings = useRef<Group>(null)
  const reduced = useReducedMotion()
  useFrame(({ clock }) => { if (rings.current && !reduced) rings.current.rotation.y = clock.elapsedTime * 0.65 })
  return <group position={[0, 0.7, -19]}>
    <pointLight color="#9dffe3" intensity={45} distance={25} />
    {!reduced && <Sparkles count={180} scale={[12, 10, 12]} size={4} speed={0.7} color="#b8ffdf" />}
    <group ref={rings}>{[0, 1, 2].map((index) => <mesh key={index} rotation={[Math.PI / 2 + index * 0.6, index * 0.7, 0]}><torusGeometry args={[2 + index * 0.5, 0.045, 10, 64]} /><meshBasicMaterial color={index === 1 ? '#ffe7a1' : '#8affef'} transparent opacity={0.8} /></mesh>)}</group>
    <Text position={[0, 3.2, 0]} fontSize={0.46} color="#d6ffef" anchorX="center">NEXUS ESTABILIZADO</Text>
  </group>
}

export function FinalArena({ step, complete, onAction, onReturn }: Props) {
  const reduced = useReducedMotion()
  const { camera } = useThree()
  const enteredRun = useRef(false)
  useEffect(() => { camera.position.set(0, 15, 31) }, [camera])
  return <>
    <color attach="background" args={['#050a1d']} />
    <fog attach="fog" args={['#050a1d', 38, 85]} />
    <hemisphereLight args={['#b5dcff', '#1b1239', 1.3]} />
    <ambientLight intensity={0.45} />
    <directionalLight position={[5, 18, 9]} intensity={2} />
    <Stars radius={100} depth={40} count={1600} factor={2} fade speed={reduced ? 0 : 1} />
    {!reduced && <Sparkles count={350} scale={[60, 10, 60]} size={2} speed={0.25} color="#9af8ff" />}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]} receiveShadow><circleGeometry args={[35, 128]} /><meshStandardMaterial color="#101d36" metalness={0.7} roughness={0.36} /></mesh>
    {[6, 13, 21, 29].map((radius) => <mesh key={radius} position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[radius, 0.035, 10, 96]} /><meshBasicMaterial color="#5888c8" transparent opacity={0.5} /></mesh>)}
    {Array.from({ length: 10 }, (_, index) => {
      const angle = index * Math.PI / 5
      return <group key={index} position={[Math.cos(angle) * 27, -1, Math.sin(angle) * 27]}>
        <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.2, 0.45, 6, 8]} /><meshStandardMaterial color="#263d5e" metalness={0.8} roughness={0.35} /></mesh>
        <mesh position={[0, 5.1, 0]}><octahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color="#74edff" emissive="#349fd1" emissiveIntensity={1.5} /></mesh>
      </group>
    })}
    <mesh position={[0, 5, -23]}><torusGeometry args={[5, 0.12, 12, 96]} /><meshStandardMaterial color="#788fff" emissive="#4c55dd" emissiveIntensity={1.4} metalness={0.8} /></mesh>
    {markers.map((marker, index) => <group key={marker.label} position={[marker.x, -1.05, marker.z]}>
      <mesh><cylinderGeometry args={[1.55, 1.8, 0.35, 48]} /><meshStandardMaterial color="#293352" emissive={marker.color} emissiveIntensity={index === step ? 1.4 : index < step || complete ? 0.8 : 0.15} metalness={0.7} roughness={0.35} /></mesh>
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[1.25, 0.08, 10, 48]} /><meshBasicMaterial color={marker.color} /></mesh>
      <Text position={[0, 1.5, 0]} fontSize={0.32} color="#ffffff" anchorX="center">{marker.label}</Text>
      {index === step && !complete && <pointLight color={marker.color} intensity={15} distance={8} />}
    </group>)}
    <group position={[0, 0.7, -19]}><mesh><icosahedronGeometry args={[1.05, 2]} /><meshStandardMaterial color={complete ? '#8dffe0' : '#b787ff'} emissive={complete ? '#57ffc3' : '#7550ce'} emissiveIntensity={2} metalness={0.7} /></mesh><mesh rotation={[1, 0.2, 0]}><torusGeometry args={[1.6, 0.07, 12, 64]} /><meshBasicMaterial color="#8cefff" /></mesh></group>
    {complete && <VictoryEffect />}
    <group position={[0, 0, 12]} onClick={(event) => { event.stopPropagation(); onReturn() }}><mesh><torusGeometry args={[1.1, 0.14, 16, 64]} /><meshStandardMaterial color="#64eaff" emissive="#286fff" emissiveIntensity={1.5} /></mesh><Text position={[0, 1.6, 0]} color="#fff" fontSize={0.25} anchorX="center">VOLVER AL NEXUS</Text></group>
    <NexusExplorer collisionZone="final" initialPosition={[0, -0.7, 9]} abilities={['neon', 'wind', 'mecha']} celebrating={complete} onMove={(position) => {
      if (Math.hypot(position[0] - markers[0].x, position[2] - markers[0].z) > 2) enteredRun.current = false
    }} onAbility={(ability, position) => {
      const index = ability === 'run' ? 0 : ability === 'pulse' ? 1 : 2
      const marker = markers[index]
      if (complete || step !== index || Math.hypot(position[0] - marker.x, position[2] - marker.z) > 1.8) return
      if (ability === 'run') { if (enteredRun.current) return; enteredRun.current = true }
      onAction(index)
    }} onInteract={(position) => {
      if (step === 3 && Math.hypot(position[0], position[2] + 19) < 2.4) onAction(3)
      else if (Math.hypot(position[0], position[2] - 12) < 1.4) onReturn()
    }} />
  </>
}
