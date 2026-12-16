import { Sparkles, Text } from '@react-three/drei'
import { MotionFloat as Float } from './MotionFloat'
import { useReducedMotion } from './motionPreference'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import { followExplorer } from './followExplorer'
import { useFollowTurn } from './useFollowTurn'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { Station } from '../data/stations'
import { VrmLumi } from './NexusExplorer'
import { isInterfaceTarget } from './gameKeyboard'
import { playGameCue } from './gameAudio'
import { advanceDoubleJump, moveRoomExplorer, movementFromKeys, smoothTurn, smoothVelocity } from './roomMovement'
import { isMissionReady, missionGateAtPosition, missionGatePositions, missionRelicPositions, relicAtPosition, selectGateOnJump, type RoomMissionState } from './nexusExploration'
import { MissionCourse } from './missionCourse'
import { WorldScenery } from './WorldScenery'
import { NeonDistrict, TaxiStations } from './NeonDistrict'
import { taxiDestination, taxiRidePosition, taxiStopsForWorld } from './neonTaxi'
import { missionEntranceAt, missionEntrances, nextWorld, transitEntranceAt, transitEntrances } from './missionEntrance'
import { getStation } from '../data/stations'
import { shouldStartCoreMission, returnPortalPosition } from './roomCore'
import { StationDiscovery } from './StationDiscovery'
import { nearDiscovery, toggleDiscovery } from './stationDiscoveryState'

type NexusRoomProps = {
  station: Station
  abilities: readonly Station['id'][]
  onReturn: () => void
  onStartMission: () => void
  onTravel: (id: Station['id']) => void
  missionState?: RoomMissionState
  onMissionAnswer: (option: number) => void
  onActivateRelic: (relicId: number) => void
}

function RoomNavigator({ station, abilities, missionActive, missionReady, celebrating, onMissionAnswer, onActivateRelic, onReturn, onStartMission, onTravel, arrivedStops, onTaxiArrival, missionPhase, onDiscovery }: Pick<NexusRoomProps, 'station' | 'abilities' | 'onMissionAnswer' | 'onActivateRelic' | 'onReturn' | 'onStartMission' | 'onTravel'> & { missionActive: boolean, missionReady: boolean, celebrating: boolean, arrivedStops: readonly number[], onTaxiArrival: (index: number) => void, missionPhase: RoomMissionState['phase'], onDiscovery: () => void }) {
  const stepAge = useRef(0)
  const pressedKeys = useRef(new Set<string>())
  const moving = useRef(false)
  const jumpQueued = useRef(false)
  const jump = useRef({ height: 0, velocity: 0, jumps: 0 })
  const running = useRef(false)
  const pulse = useRef<Group>(null)
  const pulseAge = useRef(10)
  const jumpStage = useRef(0)
  const velocity = useRef<[number, number, number]>([0, 0, 0])
  const interactQueued = useRef(false)
  const explorer = useRef<Group>(null)
  const returning = useRef(false)
  const ride = useRef<{ from: [number, number, number]; to: [number, number, number]; elapsed: number } | null>(null)
  const rideVehicle = useRef<Group>(null)
  const cameraTarget = useRef(new Vector3())
  const { camera, controls } = useThree()
  const steer = useFollowTurn(controls as OrbitControlsImpl | null)

  useEffect(() => {
    camera.position.set(0, 4.5, 14)
    const orbit = controls as OrbitControlsImpl | null
    orbit?.target.set(0, 0.35, 4.4)
    camera.lookAt(0, 0.35, 4.4)
  }, [camera, controls])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isInterfaceTarget(event.target, event.code)) return
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) jumpQueued.current = true
      }
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault()
        interactQueued.current = true
      }
      if (event.code === 'KeyQ' && !event.repeat && abilities.includes('wind')) { pulseAge.current = 0; playGameCue('pulse') }
      pressedKeys.current.add(event.code)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !isInterfaceTarget(event.target, event.code)) event.preventDefault()
      pressedKeys.current.delete(event.code)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [missionActive, station.id, abilities])

  useFrame((_, delta) => {
    if (!explorer.current) return
    if (ride.current) {
      const flight = ride.current
      flight.elapsed = Math.min(2.5, flight.elapsed + delta)
      const [x, y, z] = taxiRidePosition(flight.from, flight.to, flight.elapsed / 2.5)
      explorer.current.position.set(x, -0.7 + y, z)
      moving.current = false
      jumpStage.current = 0
      jumpQueued.current = false
      interactQueued.current = false
      const orbit = controls as OrbitControlsImpl | null
      if (orbit) followExplorer(camera.position, orbit.target, cameraTarget.current.set(x, 0.35 + y, z))
      if (flight.elapsed >= 2.5) {
        const index = taxiStopsForWorld(station.id).findIndex((stop) => stop.arrival[0] === flight.to[0] && stop.arrival[2] === flight.to[2])
        if (index > 0) onTaxiArrival(index)
        ride.current = null
        if (rideVehicle.current) rideVehicle.current.visible = false
        pressedKeys.current.clear()
      }
      return
    }
    const input = movementFromKeys(pressedKeys.current)
    const orbitTarget = (controls as OrbitControlsImpl | null)?.target
    const direction = steer(input, camera, orbitTarget?.x ?? explorer.current.position.x, orbitTarget?.z ?? explorer.current.position.z, explorer.current.rotation.y, delta)
    running.current = abilities.includes('neon') && (pressedKeys.current.has('ShiftLeft') || pressedKeys.current.has('ShiftRight')) && Boolean(direction[0] || direction[2])
    velocity.current = smoothVelocity(velocity.current, direction, delta, running.current ? 5.4 : 2.85)
    const [x, , z] = velocity.current
    moving.current = Math.hypot(x, z) > 0.15
    const jumped = jumpQueued.current
    if (jumped && jump.current.jumps === 0) playGameCue('jump')
    const nextJump = advanceDoubleJump(jump.current, jumped, delta, abilities.includes('mecha'))
    if (nextJump.didDoubleJump) playGameCue('doubleJump')
    jump.current = nextJump.state
    pulseAge.current += delta
    if (pulse.current) { pulse.current.visible = pulseAge.current < 0.6; pulse.current.position.z = 0.6 + pulseAge.current * 5; pulse.current.scale.setScalar(1 + pulseAge.current) }
    stepAge.current += delta
    if (moving.current && jump.current.height === 0 && stepAge.current > 0.48) { playGameCue('step'); stepAge.current = 0 }
    jumpStage.current = jump.current.jumps
    jumpQueued.current = false
    explorer.current.position.y = -0.7 + jump.current.height
    if (moving.current) {
      const next = moveRoomExplorer(station.id, [explorer.current.position.x, 0, explorer.current.position.z], velocity.current, delta)
      explorer.current.position.x = next[0]
      explorer.current.position.z = next[2]
      if (transitEntranceAt(station.id, next, arrivedStops)) {
        onTravel(nextWorld(station.id))
        return
      }
      if (shouldStartCoreMission(station.id, next, missionPhase)) {
        onStartMission()
      }
      if (station.id === 'neon' && missionEntranceAt(station.id, next)) {
        explorer.current.position.set(0, -0.7, 4.4)
        velocity.current = [0, 0, 0]
        onStartMission()
        return
      }
      if (!returning.current && Math.hypot(next[0], next[2] - returnPortalPosition(station.id)[2]) < 0.9) {
        returning.current = true
        onReturn()
        return
      }
      if (direction[0] || direction[2]) explorer.current.rotation.y = smoothTurn(explorer.current.rotation.y, Math.atan2(direction[0], direction[2]), delta)
    }
    const orbit = controls as OrbitControlsImpl | null
    if (orbit) followExplorer(camera.position, orbit.target, cameraTarget.current.set(explorer.current.position.x, 0.35 + jump.current.height, explorer.current.position.z))
    if (interactQueued.current) {
      const position: [number, number, number] = [explorer.current.position.x, 0, explorer.current.position.z]
      const taxi = taxiDestination(position, station.id)
      if (taxi) {
        playGameCue('taxi')
        ride.current = { from: position, to: taxi, elapsed: 0 }
        if (rideVehicle.current) rideVehicle.current.visible = true
        explorer.current.rotation.y = Math.atan2(taxi[0] - position[0], taxi[2] - position[2])
        velocity.current = [0, 0, 0]
        jump.current = { height: 0, velocity: 0, jumps: 0 }
      }
      const discovery = !taxi && nearDiscovery(position)
      if (discovery) onDiscovery()
      const relicId = !taxi && !discovery && missionActive ? relicAtPosition(position) : null
      if (relicId !== null) onActivateRelic(relicId)
      else if (!taxi && !discovery && missionReady) {
        const selectedGate = missionGateAtPosition(position)
        if (selectedGate !== null) onMissionAnswer(selectedGate)
      }
      interactQueued.current = false
    }
    if (missionReady) {
      const selectedGate = selectGateOnJump([explorer.current.position.x, 0, explorer.current.position.z], jumped)
      if (selectedGate !== null) onMissionAnswer(selectedGate)
    }
  })

  return <group ref={explorer} position={[0, -0.7, 4.4]} rotation={[0, Math.PI, 0]}>
    <group ref={rideVehicle} visible={false} position={[0, 0, 0]}>
      <mesh><boxGeometry args={[2.5, 0.35, 3.1]} /><meshStandardMaterial color="#3275a2" emissive="#125776" emissiveIntensity={1.4} metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0, 0.25, -1.15]}><boxGeometry args={[2.2, 0.45, 0.35]} /><meshStandardMaterial color="#55dfff" emissive="#185fa6" metalness={0.8} /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 1.05, -0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.32, 0.07, 10, 32]} /><meshBasicMaterial color="#ff4ce4" /></mesh>)}
      <pointLight position={[0, -0.3, 0]} color="#4ae8ff" intensity={8} distance={5} />
    </group>
    <group position={[0, 0.55, 0]}>
      <VrmLumi moving={moving} running={running} jumpStage={jumpStage} celebrating={celebrating} />
      <group ref={pulse} visible={false} position={[0, 0.7, 0.6]}><mesh><sphereGeometry args={[0.22, 16, 12]} /><meshBasicMaterial color="#66ffd8" /></mesh><pointLight color="#66ffd8" intensity={6} distance={3} /></group>
      <mesh position={[0, -1.48, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.58, 0.67, 40]} /><meshBasicMaterial color="#b486ff" transparent opacity={0.78} /></mesh>
    </group>
  </group>
}

function MissionRelics({ station, activatedRelicIds, onActivateRelic }: { station: Station, activatedRelicIds: readonly number[], onActivateRelic: (relicId: number) => void }) {
  return <group>
    {missionRelicPositions.map(([x, , z], index) => {
      const activated = activatedRelicIds.includes(index)
      return <Float key={index} speed={1.05 + index * 0.12} floatIntensity={0.34} rotationIntensity={0.28}>
        <group position={[x, -0.35, z]} onClick={(event) => { event.stopPropagation(); onActivateRelic(index) }}>
          <mesh castShadow><octahedronGeometry args={[0.48, 1]} /><meshStandardMaterial color={activated ? '#97ffe5' : station.theme.primary} emissive={activated ? '#45e9bc' : station.theme.secondary} emissiveIntensity={activated ? 2.1 : 1.25} metalness={0.82} roughness={0.12} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.72, 0.045, 10, 42]} /><meshBasicMaterial color={activated ? '#ffffff' : station.theme.secondary} transparent opacity={0.86} /></mesh>
          <pointLight color={activated ? '#8dffe3' : station.theme.secondary} intensity={activated ? 6 : 3.2} distance={4.5} />
          <Text position={[0, 0.92, 0]} fontSize={0.14} color="#ffffff" anchorX="center">{activated ? `FRAGMENTO ${index + 1} · ACTIVO` : `FRAGMENTO ${index + 1}`}</Text>
        </group>
      </Float>
    })}
  </group>
}

function RewardPulse({ name, icon }: { name: string, icon: string }) {
  const reward = useRef<Group>(null)
  const reduced = useReducedMotion()

  useFrame(({ clock }) => {
    if (!reward.current) return
    if (reduced) return
    reward.current.rotation.y = clock.elapsedTime * 0.9
    reward.current.position.y = 0.35 + Math.sin(clock.elapsedTime * 2.2) * 0.16
  })

  return <group ref={reward} position={[0, 0.35, 2.65]}>
    <pointLight color="#a7fff1" intensity={18} distance={7} />
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.12, 0.1, 16, 64]} /><meshStandardMaterial color="#66ffd8" emissive="#66ffd8" emissiveIntensity={3.2} metalness={0.88} roughness={0.12} /></mesh>
    <mesh><octahedronGeometry args={[0.42, 1]} /><meshStandardMaterial color="#fff8c7" emissive="#b9ffea" emissiveIntensity={2.8} metalness={0.7} roughness={0.1} /></mesh>
    <Text position={[0, 1.35, 0]} fontSize={0.22} color="#b9ffea" anchorX="center">MISIÓN ESTABILIZADA</Text>
    <Text position={[0, 0.93, 0]} fontSize={0.17} color="#ffffff" anchorX="center">{`RECOMPENSA · ${icon} ${name}`}</Text>
  </group>
}

function VoidRift() {
  const rift = useRef<Group>(null)
  const reduced = useReducedMotion()
  useFrame(({ clock }) => {
    if (rift.current && !reduced) rift.current.rotation.z = clock.elapsedTime * 0.55
  })
  return <group ref={rift} position={[0, -0.95, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh><torusGeometry args={[2.4, 0.22, 18, 88]} /><meshStandardMaterial color="#ff3b9d" emissive="#7d004c" emissiveIntensity={4} /></mesh>
    <mesh><circleGeometry args={[2.25, 64]} /><meshBasicMaterial color="#06000f" transparent opacity={0.92} /></mesh>
    <pointLight color="#ff2e9a" intensity={22} distance={9} />
    <Text position={[0, -2.8, 0]} rotation={[Math.PI / 2, 0, 0]} fontSize={0.24} color="#ffd2eb" anchorX="center">GRIETA DIMENSIONAL · MISIÓN FALLIDA</Text>
  </group>
}

function MissionGate({ station, option, index, onAnswer }: { station: Station, option: string, index: number, onAnswer: (option: number) => void }) {
  const gate = useRef<Group>(null)
  const reduced = useReducedMotion()

  useFrame(({ clock }) => {
    if (!gate.current) return
    if (reduced) return
    gate.current.rotation.y = Math.sin(clock.elapsedTime * 1.15 + index) * 0.16
    gate.current.position.y = Math.sin(clock.elapsedTime * 2 + index) * 0.1
  })

  const x = missionGatePositions[index][0]
  return <group ref={gate} position={[x, 0, 0]} onClick={(event) => { event.stopPropagation(); onAnswer(index) }}>
    <mesh castShadow><boxGeometry args={[1.35, 2.2, 0.32]} /><meshStandardMaterial color={station.theme.primary} emissive={station.theme.primary} emissiveIntensity={1.35} metalness={0.82} roughness={0.18} /></mesh>
    <mesh position={[0, 0.1, 0.2]}><circleGeometry args={[0.35, 24]} /><meshBasicMaterial color={station.theme.secondary} /></mesh>
    <mesh position={[0, 0.1, 0.24]} rotation={[0, 0, Math.PI / 4]}><torusGeometry args={[0.5, 0.045, 10, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.76} /></mesh>
    <pointLight position={[0, 0.25, 0.35]} color={station.theme.secondary} intensity={4.8} distance={3.4} />
    <Text position={[0, 1.55, 0.25]} maxWidth={3.8} fontSize={0.25} color="#ffffff" anchorX="center" textAlign="center">{option}</Text>
  </group>
}

function RoomArchitecture({ station }: Pick<NexusRoomProps, 'station'>) {
  const orbit = useRef<Group>(null)
  const reduced = useReducedMotion()

  useFrame(({ clock }) => {
    if (orbit.current && !reduced) orbit.current.rotation.y = clock.elapsedTime * 0.18
  })

  return (
    <group ref={orbit}>
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const angle = (index / 6) * Math.PI * 2 + Math.PI / 6
        return (
          <Float key={index} speed={1.1 + index * 0.05} rotationIntensity={0.18} floatIntensity={0.32}>
            <mesh position={[Math.cos(angle) * (station.id === 'neon' ? 10.1 : 21), 0.3 + (index % 2) * 0.55, Math.sin(angle) * (station.id === 'neon' ? 10.1 : 21)]} rotation={[0, -angle, 0]}>
              <boxGeometry args={[0.38, 2.15 + (index % 2) * 0.55, 0.38]} />
              <meshStandardMaterial color={station.theme.primary} emissive={station.theme.primary} emissiveIntensity={1.6} metalness={0.85} roughness={0.2} />
            </mesh>
          </Float>
        )
      })}
    </group>
  )
}

function StationLandscape({ station }: Pick<NexusRoomProps, 'station'>) {
  if (station.id === 'neon') {
    return <group>
      {[-1, 1].map((side) => <group key={side} position={[side * 5.4, 0.15, -1.4]}>
        {[0, 1, 2].map((index) => <group key={index} position={[0, index * 1.55, index % 2 ? -0.5 : 0.3]}>
          <mesh><boxGeometry args={[1.7, 1.35, 1.3]} /><meshStandardMaterial color="#21104d" emissive="#f725d0" emissiveIntensity={0.35 + index * 0.16} metalness={0.9} roughness={0.18} /></mesh>
          {[-0.48, 0, 0.48].map((windowX) => <mesh key={windowX} position={[windowX, 0, 0.66]}><boxGeometry args={[0.22, 0.45, 0.025]} /><meshBasicMaterial color={index % 2 ? '#28d8ff' : '#ff5ce1'} /></mesh>)}
        </group>)}
      </group>)}
      <mesh position={[0, -1.25, 2.4]}><boxGeometry args={[3.8, 0.08, 7.2]} /><meshStandardMaterial color="#0c1432" emissive="#28d8ff" emissiveIntensity={0.5} metalness={0.85} /></mesh>
      {[-1, 0, 1].map((x) => <mesh key={x} position={[x * 0.85, -1.17, 3.3]}><boxGeometry args={[0.36, 0.02, 1.1]} /><meshBasicMaterial color="#f725d0" /></mesh>)}
      {[-1, 1].map((side) => <group key={`lamp-${side}`} position={[side * 2.35, -0.35, 2.1]}>
        <mesh><cylinderGeometry args={[0.055, 0.08, 1.8, 10]} /><meshStandardMaterial color="#2a2256" metalness={0.9} /></mesh>
        <mesh position={[0, 0.95, 0]}><sphereGeometry args={[0.18, 16, 12]} /><meshBasicMaterial color="#28d8ff" /></mesh>
        <pointLight position={[0, 0.95, 0]} color="#28d8ff" intensity={2.8} distance={3.5} />
      </group>)}
      <Float speed={1.6} floatIntensity={0.35}><group position={[0, 2.7, -2.9]}>
        <mesh><boxGeometry args={[3.1, 0.7, 0.08]} /><meshBasicMaterial color="#281560" transparent opacity={0.82} /></mesh>
        <Text position={[0, 0, 0.08]} fontSize={0.24} color="#74f4ff" anchorX="center">NEXUS // NEON DISTRICT</Text>
      </group></Float>
    </group>
  }
  if (station.id === 'wind') {
    return <group>
      {[[-10, 2.8, -7], [10, 3.5, -7], [-8, 4.8, 5], [8, 5.4, 5]].map(([x, y, z], index) => <Float key={index} speed={0.8 + index * 0.12} floatIntensity={0.75} rotationIntensity={0.15}>
        <mesh position={[x, y, z]}><dodecahedronGeometry args={[0.75 + index * 0.1, 0]} /><meshStandardMaterial color="#8c5cff" emissive="#66ffd8" emissiveIntensity={1.35} metalness={0.68} roughness={0.22} /></mesh>
      </Float>)}
      {[0, 1, 2].map((index) => <mesh key={index} position={[0, 3 + index * 0.7, -10]} rotation={[Math.PI / 2.8, index, 0]}><torusGeometry args={[2.25 + index * 0.5, 0.055, 12, 72]} /><meshBasicMaterial color="#66ffd8" transparent opacity={0.68} /></mesh>)}
      {[-1, 1].map((side) => <Float key={`isle-${side}`} speed={0.7} floatIntensity={0.36} rotationIntensity={0.08}>
        <group position={[side * 10, 0.2, 4]}>
          <mesh rotation={[0, Math.PI / 4, 0]}><cylinderGeometry args={[1.45, 0.75, 0.45, 6]} /><meshStandardMaterial color="#233a61" emissive="#384a83" emissiveIntensity={0.38} metalness={0.7} roughness={0.3} /></mesh>
          <mesh position={[0, 0.65, 0]}><coneGeometry args={[0.32, 1.5, 5]} /><meshStandardMaterial color="#9d8cff" emissive="#66ffd8" emissiveIntensity={0.85} /></mesh>
          <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.04, 10, 48]} /><meshBasicMaterial color="#a9ffe9" /></mesh>
        </group>
      </Float>)}
    </group>
  }
  return <group>
    {[-1, 1].map((side) => <group key={side} position={[side * 10, -0.2, -5]} rotation={[0, 0, side * 0.18]}>
      <mesh><boxGeometry args={[1.15, 4.5, 1.15]} /><meshStandardMaterial color="#432a32" emissive="#ff8a3d" emissiveIntensity={0.85} metalness={0.95} roughness={0.24} /></mesh>
      <mesh position={[0, 2.45, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.28, 0.28, 3.4, 12]} /><meshStandardMaterial color="#ffe066" emissive="#ffe066" emissiveIntensity={1.25} metalness={0.9} roughness={0.18} /></mesh>
    </group>)}
    <mesh position={[0, -0.8, -10]}><boxGeometry args={[5.6, 0.8, 1.2]} /><meshStandardMaterial color="#242438" metalness={0.95} roughness={0.23} /></mesh>
    {[0, 1, 2, 3].map((index) => <mesh key={index} position={[-2.4 + index * 1.6, -0.22, -9.35]}><boxGeometry args={[0.95, 0.48, 0.14]} /><meshStandardMaterial color="#ff8a3d" emissive="#ff8a3d" emissiveIntensity={1.4} /></mesh>)}
    {[-1, 1].map((side) => <group key={`drone-${side}`} position={[side * 8, 3.2, -5]} rotation={[0, side * 0.5, 0]}>
      <mesh><sphereGeometry args={[0.52, 18, 14]} /><meshStandardMaterial color="#344158" emissive="#ff8a3d" emissiveIntensity={0.52} metalness={0.96} roughness={0.18} /></mesh>
      <mesh position={[0, 0, 0.48]}><circleGeometry args={[0.16, 20]} /><meshBasicMaterial color="#ffe066" /></mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.58, 0.045, 8, 36]} /><meshBasicMaterial color="#ffb15a" /></mesh>
    </group>)}
    <group position={[0, 1.35, -12]}>
      <mesh><boxGeometry args={[3.2, 1.25, 0.18]} /><meshStandardMaterial color="#172033" emissive="#202c43" emissiveIntensity={0.5} metalness={0.94} /></mesh>
      <Text position={[0, 0.22, 0.11]} fontSize={0.22} color="#ffe066" anchorX="center">HANGAR // MATERIAL LAB</Text>
      <Text position={[0, -0.22, 0.11]} fontSize={0.12} color="#ff9a4d" anchorX="center">METALNESS · ROUGHNESS · ESCALA</Text>
    </group>
  </group>
}

export function NexusRoom({ station, abilities, onReturn, onStartMission, onTravel, missionState, onMissionAnswer, onActivateRelic }: NexusRoomProps) {
  const reduced = useReducedMotion()
  const [discovery, setDiscovery] = useState({ activated: false, paused: false })
  const interactDiscovery = () => { playGameCue('fragment'); setDiscovery((current) => toggleDiscovery(current, station.id)) }
  const [arrivedStops, setArrivedStops] = useState<number[]>([])
  const missionActive = missionState?.phase === 'active'
  const missionReady = missionState ? isMissionReady(missionState) : false
  const inVoid = missionState?.phase === 'void'
  return (
    <group>
      <RoomNavigator station={station} abilities={abilities} missionActive={missionActive} missionReady={missionReady} celebrating={missionState?.phase === 'success'} missionPhase={missionState?.phase ?? 'idle'} onDiscovery={interactDiscovery} onStartMission={onStartMission} onTravel={onTravel} arrivedStops={arrivedStops} onTaxiArrival={(index) => setArrivedStops((current) => current.includes(index) ? current : [...current, index])} onMissionAnswer={onMissionAnswer} onActivateRelic={onActivateRelic} onReturn={onReturn} />
      <color attach="background" args={[station.id === 'wind' ? '#302315' : station.id === 'mecha' ? '#101923' : '#070b20']} />
      <fog attach="fog" args={[station.id === 'wind' ? '#6b4b25' : station.id === 'mecha' ? '#182735' : '#111032', 60, 120]} />
      <hemisphereLight args={['#bdc9ff', '#09020f', 1.05]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[4, 7, 5]} intensity={2.35} color="#dcd5ff" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-far={30} />
      <pointLight position={[0, 2, 0]} color={station.theme.primary} intensity={20} distance={14} />
      <pointLight position={[-4, 1, -3]} color={station.theme.secondary} intensity={12} distance={9} />
      {!reduced && <Sparkles count={320} scale={[70, 10, 70]} size={2.1} speed={0.35} color={station.theme.secondary} />}
      {station.id === 'wind' && !reduced && <Sparkles position={[0, -0.65, 0]} count={420} scale={[60, 2.5, 60]} size={3.2} speed={0.8} opacity={0.55} color="#ffc85e" />}
      {station.id === 'neon' && !reduced && <Sparkles position={[0, 3, 0]} count={180} scale={[48, 7, 48]} size={2.7} speed={0.55} opacity={0.6} color="#f725d0" />}
      {station.id === 'mecha' && !reduced && <Sparkles position={[0, 0.5, 0]} count={150} scale={[40, 4, 40]} size={2.4} speed={0.65} opacity={0.65} color="#ff8a3d" />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, 0]} receiveShadow>
        <circleGeometry args={[60, 144]} />
        <meshPhysicalMaterial color="#10092b" metalness={0.78} roughness={0.27} clearcoat={0.26} clearcoatRoughness={0.28} />
      </mesh>
      {[6.1, 8.7, 10.8].map((radius, index) => <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.38 + index * 0.01, 0]}>
        <torusGeometry args={[radius, 0.025, 10, 112]} />
        <meshBasicMaterial color={station.theme.secondary} transparent opacity={0.18 + index * 0.08} />
      </mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.36, 0]}>
        <torusGeometry args={[station.id === 'neon' ? 3.1 : 5, 0.09, 16, 96]} />
        <meshStandardMaterial color={station.theme.secondary} emissive={station.theme.secondary} emissiveIntensity={2.4} metalness={0.95} roughness={0.16} />
      </mesh>
      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.45}>
        <mesh position={[0, 0.3, 0]} castShadow onClick={(event) => { if (station.id !== 'neon' && missionState?.phase === 'idle') { event.stopPropagation(); onStartMission() } }}>
          <icosahedronGeometry args={[1.25, 2]} />
          <meshStandardMaterial color={station.theme.primary} emissive={station.theme.primary} emissiveIntensity={1.5} metalness={0.7} roughness={0.17} />
        </mesh>
      </Float>
      {station.id !== 'neon' && (!missionState || missionState.phase === 'idle') && <Text position={[0, 2.25, 0]} maxWidth={7} textAlign="center" fontSize={0.21} color="#ffffff" anchorX="center">ACÉRCATE AL NÚCLEO PARA INICIAR LA PRUEBA</Text>}
      {station.id === 'neon' && missionEntrances(station.id).map(([x, , z], index) => <group key={`mission-entrance-${index}`} position={[x, 0.1, z]}>
        <mesh><torusGeometry args={[1, 0.13, 16, 64]} /><meshStandardMaterial color={station.theme.secondary} emissive={station.theme.primary} emissiveIntensity={2} /></mesh>
        <mesh><circleGeometry args={[0.86, 48]} /><meshBasicMaterial color={station.theme.secondary} transparent opacity={0.42} side={2} /></mesh>
        <pointLight color={station.theme.secondary} intensity={8} distance={5} />
        <Text position={[0, 1.5, 0]} maxWidth={4} textAlign="center" fontSize={0.2} color="#ffffff" anchorX="center">PRUEBA DEL NÚCLEO</Text>
        <Text position={[0, 1.2, 0]} fontSize={0.14} color="#ffffff" anchorX="center">ATRAVIESA PARA ENTRAR</Text>
      </group>)}
      {transitEntrances(station.id, arrivedStops).map(([x, , z], index) => <group key={`transit-entrance-${index}`} position={[x, 0.1, z]} onClick={(event) => { event.stopPropagation(); onTravel(nextWorld(station.id)) }}>
        <mesh><torusGeometry args={[1, 0.13, 16, 64]} /><meshStandardMaterial color="#5adfff" emissive="#477dff" emissiveIntensity={2} /></mesh>
        <mesh><circleGeometry args={[0.86, 48]} /><meshBasicMaterial color="#5995ff" transparent opacity={0.42} side={2} /></mesh>
        <pointLight color="#62d9ff" intensity={8} distance={5} />
        <Text position={[0, 1.5, 0]} maxWidth={5} textAlign="center" fontSize={0.19} color="#ffffff" anchorX="center">{`VIAJAR A ${getStation(nextWorld(station.id))?.name.toUpperCase()}`}</Text>
        <Text position={[0, 1.2, 0]} fontSize={0.14} color="#ffffff" anchorX="center">ATRAVIESA PARA VIAJAR</Text>
      </group>)}
      {station.id !== 'neon' && <group position={[-27, -1.32, -30]}>
        <mesh><cylinderGeometry args={[7, 7.4, 0.18, 64]} /><meshStandardMaterial color={station.id === 'wind' ? '#1b3448' : '#28303a'} metalness={0.65} roughness={0.38} /></mesh>
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[6.4, 6.48, 64]} /><meshBasicMaterial color={station.theme.secondary} /></mesh>
        {[-1, 1].map((side) => <group key={side} position={[side * 5.5, 0, -4]}>
          <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.22, 0.4, 4.4, 16]} /><meshStandardMaterial color={station.id === 'wind' ? '#9baec2' : '#606b78'} metalness={0.75} roughness={0.3} /></mesh>
          <mesh position={[0, 4.5, 0]}><sphereGeometry args={[0.32, 16, 12]} /><meshStandardMaterial color={station.theme.secondary} emissive={station.theme.primary} emissiveIntensity={2} /></mesh>
        </group>)}
        <Text position={[0, 4.8, -5]} maxWidth={12} textAlign="center" fontSize={0.6} color="#f1ffff" anchorX="center">{station.id === 'wind' ? 'MIRADOR DEL VIENTO' : 'PLATAFORMA MECHA'}</Text>
      </group>}
      <TaxiStations world={station.id} />
      {station.id === 'neon' && <NeonDistrict />}
      <RoomArchitecture station={station} />
      <group position={[0, 1.015, 0]} scale={1.7}><StationLandscape station={station} /></group>
      <group position={[0, 0.5075, 0]} scale={1.35}><WorldScenery station={station} /></group>
      <StationDiscovery station={station} state={discovery} onInteract={interactDiscovery} />
      {missionActive && <MissionRelics station={station} activatedRelicIds={missionState?.activatedRelicIds ?? []} onActivateRelic={onActivateRelic} />}
      {missionReady && <MissionCourse station={station} />}
      {missionReady && <group position={[0, -0.32, missionGatePositions[0][2]]}>
        {station.room.challenge.options.map((option, index) => <MissionGate key={option} station={station} option={option} index={index} onAnswer={onMissionAnswer} />)}
        <Text position={[0, 3.2, 0]} maxWidth={13} fontSize={0.32} color="#ffffff" anchorX="center" textAlign="center">{station.room.challenge.question}</Text>
        <Text position={[0, -1.05, 0]} fontSize={0.22} color="#ffb1d9" anchorX="center">SALTA EN UNA RUTA O PULSA E · 2 FALLAS = GRIETA</Text>
      </group>}
      {missionActive && !missionReady && <Text position={[0, 1.78, 1.7]} fontSize={0.2} color={station.theme.secondary} anchorX="center">ACTIVA LOS 3 FRAGMENTOS DE RESONANCIA PARA MATERIALIZAR LAS COMPUERTAS</Text>}
      {missionState?.phase === 'success' && missionState.reward && <RewardPulse name={missionState.reward.name} icon={missionState.reward.icon} />}
      {inVoid && <VoidRift />}
      <group position={[0, -0.1, returnPortalPosition(station.id)[2]]} onClick={(event) => { event.stopPropagation(); onReturn() }}>
        <mesh>
          <torusGeometry args={[0.9, 0.13, 16, 72]} />
          <meshStandardMaterial color="#8defff" emissive="#3d8cff" emissiveIntensity={2.8} metalness={0.9} roughness={0.12} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.82, 64]} />
          <meshBasicMaterial color="#304fff" transparent opacity={0.34} />
        </mesh>
        <pointLight color="#65dcff" intensity={11} distance={5} />
        <Text position={[0, 1.5, 0]} fontSize={0.25} color="#c8f8ff" anchorX="center">REGRESAR AL NEXUS</Text>
        <Text position={[0, 1.18, 0]} fontSize={0.14} color="#ffffff" anchorX="center">ATRAVIESA EL PORTAL</Text>
      </group>
      <Text position={[0, 3.35, 0]} fontSize={0.44} color="#f7f2ff" anchorX="center">
        {`SALA · ${station.name.toUpperCase()}`}
      </Text>
    </group>
  )
}
