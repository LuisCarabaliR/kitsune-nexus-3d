import { Float, Text, useGLTF } from '@react-three/drei'
import { memo, Suspense, useMemo } from 'react'
import { Box3, Vector3 } from 'three'
import type { Station } from '../data/stations'

function City() {
  return <group>
    {Array.from({ length: 9 }, (_, i) => {
      const x = (i - 4) * 3.7
      const height = 4 + (i * 7 % 5) * 1.2
      return <group key={i} position={[x, -1.45, -14]}>
        <mesh position={[0, height / 2, 0]}><boxGeometry args={[2.5, height, 2.8]} /><meshStandardMaterial color="#111c39" metalness={0.7} roughness={0.42} /></mesh>
        {Array.from({ length: 4 }, (_, row) => <mesh key={row} position={[0, 1.1 + row * 0.8, 1.41]}><boxGeometry args={[1.85, 0.09, 0.025]} /><meshBasicMaterial color={i % 2 ? '#18dfff' : '#fa41d9'} /></mesh>)}
        <mesh position={[0, height + 0.16, 0]}><cylinderGeometry args={[0.95, 1.1, 0.32, 24]} /><meshStandardMaterial color="#31465c" metalness={0.9} roughness={0.22} /></mesh>
        <mesh position={[0, height + 0.95, 0]}><cylinderGeometry args={[0.025, 0.08, 1.5, 10]} /><meshStandardMaterial color="#7bc3db" metalness={0.85} roughness={0.25} /></mesh>
        <mesh position={[0, height + 1.72, 0]}><sphereGeometry args={[0.13, 12, 8]} /><meshBasicMaterial color="#ff58d8" /></mesh>
      </group>
    })}
  </group>
}

function Sanctuary() {
  return <group>
    <mesh position={[0, 5.8, -16]}><sphereGeometry args={[3.2, 32, 24]} /><meshBasicMaterial color="#bdcbff" /></mesh>
    {[-1, 1].map((side) => <group key={side} position={[side * 9.5, -1.1, -8]}>
      <mesh position={[0, 1.8, 0]}><cylinderGeometry args={[0.34, 0.45, 3.6, 12]} /><meshStandardMaterial color="#bdc6d0" roughness={0.8} /></mesh>
      <mesh position={[0, 3.75, 0]}><boxGeometry args={[1.15, 0.38, 1.15]} /><meshStandardMaterial color="#b2bfd3" roughness={0.7} /></mesh>
      <mesh position={[0, 4.1, 0]}><coneGeometry args={[0.72, 0.6, 4]} /><meshStandardMaterial color="#8f86b8" metalness={0.35} roughness={0.5} /></mesh>
      <Float speed={0.8} floatIntensity={0.4}><mesh position={[0, 5, 0]}><octahedronGeometry args={[0.42, 0]} /><meshStandardMaterial color="#85ffe3" emissive="#4dffcd" emissiveIntensity={1.5} /></mesh></Float>
    </group>)}
    {[-1, 1].map((side) => <Suspense key={side} fallback={null}><Lantern position={[side * 10, 0.2, 5]} /></Suspense>)}
  </group>
}

function Lantern({ position }: { position: [number, number, number] }) {
  const model = useGLTF(`${import.meta.env.BASE_URL}assets/lantern.glb`)
  const normalized = useMemo(() => {
    const scene = model.scene.clone(true)
    const box = new Box3().setFromObject(scene)
    const center = box.getCenter(new Vector3())
    const size = box.getSize(new Vector3())
    scene.position.sub(center)
    const scale = 2.3 / Math.max(size.x, size.y, size.z, 0.01)
    return { scene, scale }
  }, [model.scene])
  return <group position={position}><primitive object={normalized.scene} scale={normalized.scale} /><pointLight position={[0, 0.4, 0]} color="#ffc78f" intensity={4} distance={5} /></group>
}

function Hangar() {
  return <group>
    {[-1, 1].map((side) => <group key={side} position={[side * 10, -1.3, -5]}>
      <mesh position={[0, 3.3, 0]}><boxGeometry args={[0.55, 6.6, 0.7]} /><meshStandardMaterial color="#45505b" metalness={0.9} roughness={0.38} /></mesh>
      <mesh position={[0, 6.6, 0]}><boxGeometry args={[1.1, 0.32, 1.2]} /><meshStandardMaterial color="#ffad45" emissive="#d65c0c" emissiveIntensity={1.2} /></mesh>
      <mesh position={[0, 0.55, 4]}><boxGeometry args={[2.3, 1.1, 1.6]} /><meshStandardMaterial color="#58626b" metalness={0.8} roughness={0.5} /></mesh>
      <mesh position={[0, 0.55, 4.81]}><boxGeometry args={[1.65, 0.14, 0.03]} /><meshBasicMaterial color="#ffc55c" /></mesh>
    </group>)}
    <Suspense fallback={null}><HelmetExhibit /></Suspense>
  </group>
}

function HelmetExhibit() {
  const model = useGLTF(`${import.meta.env.BASE_URL}assets/scifi-helmet/SciFiHelmet.gltf`)
  return <group position={[0, 1.2, -11]}>
    <mesh position={[0, -1.7, 0]}><cylinderGeometry args={[2.5, 2.8, 0.3, 48]} /><meshStandardMaterial color="#303c4a" metalness={0.85} roughness={0.35} /></mesh>
    <primitive object={model.scene} scale={1.15} />
    <pointLight position={[1, 2, 3]} intensity={20} distance={9} color="#ffc677" />
    <Text position={[0, -1.3, 2]} fontSize={0.24} color="#ffc46b" anchorX="center">CASCO DE EXPLORACIÓN</Text>
  </group>
}

export const WorldScenery = memo(function WorldScenery({ station }: { station: Station }) {
  return station.id === 'neon' ? <City /> : station.id === 'wind' ? <Sanctuary /> : <Hangar />
})

// Descarga estos modelos en segundo plano cuando la app ya está abierta.
if (typeof window !== 'undefined') {
  const preload = () => {
    useGLTF.preload(`${import.meta.env.BASE_URL}assets/lantern.glb`)
    useGLTF.preload(`${import.meta.env.BASE_URL}assets/scifi-helmet/SciFiHelmet.gltf`)
  }
  window.setTimeout(preload, 4000)
}
