import { Text } from '@react-three/drei'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useRef, type MutableRefObject } from 'react'
import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type Group } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Vector3 } from 'three'
import { followExplorer } from './followExplorer'
import { useFollowTurn } from './useFollowTurn'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm'
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from '@pixiv/three-vrm-animation'
import { advanceDoubleJump, moveExplorer, movementFromKeys, smoothTurn, smoothVelocity } from './roomMovement'
import { needsVrm0Rotation } from './vrmOrientation'
import { selectAvatarMotion, type AvatarMotion } from './avatarMotion'
import { isInterfaceTarget } from './gameKeyboard'
import { playGameCue } from './gameAudio'

type NexusExplorerProps = {
  collisionZone?: 'plaza' | 'final'
  onMove?: (position: [number, number, number]) => void
  initialPosition?: [number, number, number]
  onInteract?: (position: [number, number, number]) => void
  abilities?: readonly ('neon' | 'wind' | 'mecha')[]
  onAbility?: (ability: 'run' | 'pulse' | 'jump', position: [number, number, number]) => void
  celebrating?: boolean
}

const avatarUrl = `${import.meta.env.BASE_URL}assets/lumi-hero.vrm`
const motionUrls = [
  `${import.meta.env.BASE_URL}assets/animations/lumi-idle.vrma`,
  `${import.meta.env.BASE_URL}assets/animations/lumi-walk.vrma`,
  `${import.meta.env.BASE_URL}assets/animations/lumi-happy.vrma`,
  `${import.meta.env.BASE_URL}assets/animations/lumi-run.vrma`,
  `${import.meta.env.BASE_URL}assets/animations/lumi-jump.vrma`,
  `${import.meta.env.BASE_URL}assets/animations/lumi-double-jump.vrma`,
]

export function VrmLumi({ moving, running, jumpStage, celebrating = false }: { moving: MutableRefObject<boolean>, running?: MutableRefObject<boolean>, jumpStage?: MutableRefObject<number>, celebrating?: boolean }) {
  const gltf = useLoader(GLTFLoader, avatarUrl, (loader) => loader.register((parser) => new VRMLoaderPlugin(parser)))
  const motionGltfs = useLoader(GLTFLoader, motionUrls, (loader) => loader.register((parser) => new VRMAnimationLoaderPlugin(parser)))
  const vrm = gltf.userData.vrm as VRM | undefined
  const visual = useRef<Group>(null)
  const mixer = useRef<AnimationMixer | null>(null)
  const actions = useRef<Partial<Record<AvatarMotion, AnimationAction>>>({})
  const activeMotion = useRef<AvatarMotion>('idle')
  const previousJumpStage = useRef(0)
  const airTime = useRef(0)
  const flipTime = useRef(1)

  useEffect(() => {
    if (!vrm?.meta || !('metaVersion' in vrm.meta)) return
    if (needsVrm0Rotation(vrm.meta.metaVersion)) VRMUtils.rotateVRM0(vrm)
  }, [vrm])

  useEffect(() => {
    if (!vrm) return
    const [idleGltf, walkGltf, happyGltf, runGltf, jumpGltf, doubleJumpGltf] = motionGltfs
    const idleAnimation = idleGltf?.userData.vrmAnimations?.[0]
    const walkAnimation = walkGltf?.userData.vrmAnimations?.[0]
    const happyAnimation = happyGltf?.userData.vrmAnimations?.[0]
    const runAnimation = runGltf?.userData.vrmAnimations?.[0]
    const jumpAnimation = jumpGltf?.userData.vrmAnimations?.[0]
    const doubleJumpAnimation = doubleJumpGltf?.userData.vrmAnimations?.[0]
    if (!idleAnimation || !walkAnimation || !happyAnimation || !runAnimation || !jumpAnimation || !doubleJumpAnimation) return

    const nextMixer = new AnimationMixer(vrm.scene)
    const idle = nextMixer.clipAction(createVRMAnimationClip(idleAnimation, vrm)).setLoop(LoopRepeat, Infinity)
    const walk = nextMixer.clipAction(createVRMAnimationClip(walkAnimation, vrm)).setLoop(LoopRepeat, Infinity)
    const happy = nextMixer.clipAction(createVRMAnimationClip(happyAnimation, vrm)).setLoop(LoopOnce, 1)
    const run = nextMixer.clipAction(createVRMAnimationClip(runAnimation, vrm)).setLoop(LoopRepeat, Infinity)
    const jumpClip = createVRMAnimationClip(jumpAnimation, vrm)
    const airClip = createVRMAnimationClip(doubleJumpAnimation, vrm)
    jumpClip.tracks = jumpClip.tracks.filter((track) => !track.name.endsWith('.position'))
    airClip.tracks = airClip.tracks.filter((track) => !track.name.endsWith('.position'))
    const jump = nextMixer.clipAction(jumpClip).setLoop(LoopOnce, 1)
    const air = nextMixer.clipAction(airClip).setLoop(LoopRepeat, Infinity)
    const doubleJump = nextMixer.clipAction(airClip.clone()).setLoop(LoopRepeat, Infinity)
    jump.clampWhenFinished = true
    happy.clampWhenFinished = true
    actions.current = { idle, walk, run, happy, jump, air, doubleJump }
    activeMotion.current = 'idle'
    idle.play()
    mixer.current = nextMixer

    return () => {
      nextMixer.stopAllAction()
      mixer.current = null
      actions.current = {}
    }
  }, [motionGltfs, vrm])

  useFrame(({ clock }, delta) => {
    if (!vrm) return
    const stage = jumpStage?.current ?? 0
    if (stage === 1 && previousJumpStage.current === 0) airTime.current = 0
    if (stage === 2 && previousJumpStage.current !== 2) flipTime.current = 0
    if (stage > 0) airTime.current += delta
    flipTime.current += delta
    previousJumpStage.current = stage
    if (visual.current) {
      const progress = Math.min(1, flipTime.current / 0.55)
      visual.current.rotation.x = stage === 2 && progress < 1 ? -Math.PI * 2 * (progress * progress * (3 - 2 * progress)) : 0
    }
    const nextMotion = selectAvatarMotion({ moving: moving.current, running: running?.current ?? false, jump: stage, airTime: airTime.current, celebrating })
    if (nextMotion !== activeMotion.current) {
      actions.current[activeMotion.current]?.fadeOut(0.16)
      actions.current[nextMotion]?.reset().setEffectiveWeight(1).fadeIn(0.16).play()
      activeMotion.current = nextMotion
    }
    mixer.current?.update(delta)
    vrm.update(delta)
    vrm.expressionManager?.setValue('blink', Math.max(0, Math.sin(clock.elapsedTime * 2.1) - 0.94) * 16)
  })

  if (!vrm) return null
  return <group ref={visual} position={[0, 0.32, 0]} scale={1.42}>
    <primitive object={vrm.scene} position={[0, -1 / 1.42, 0]} />
  </group>
}

export function NexusExplorer({ onMove, onInteract, onAbility, abilities = [], celebrating = false, initialPosition = [0, -0.7, 4.8], collisionZone = 'plaza' }: NexusExplorerProps) {
  const { camera, controls } = useThree()
  const steer = useFollowTurn(controls as OrbitControlsImpl | null)
  const explorer = useRef<Group>(null)
  const cameraTarget = useRef(new Vector3())
  const moving = useRef(false)
  const runningMotion = useRef(false)
  const pressedKeys = useRef(new Set<string>())
  const jumpQueued = useRef(false)
  const jump = useRef({ height: 0, velocity: 0, jumps: 0 })
  const jumpStage = useRef(0)
  const doubleSpark = useRef<Group>(null)
  const doubleSparkAge = useRef(10)
  const velocity = useRef<[number, number, number]>([0, 0, 0])
  const pulse = useRef<Group>(null)
  const pulseAge = useRef(10)
  const stepAge = useRef(0)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isInterfaceTarget(event.target, event.code)) return
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) jumpQueued.current = true
      }
      if (event.code === 'KeyE' && !event.repeat && explorer.current) onInteract?.([explorer.current.position.x, 0, explorer.current.position.z])
      if (event.code === 'KeyQ' && !event.repeat && abilities.includes('wind') && explorer.current) {
        playGameCue('pulse')
        pulseAge.current = 0
        onAbility?.('pulse', [explorer.current.position.x, 0, explorer.current.position.z])
      }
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
  }, [onInteract, onAbility, abilities])

  useFrame(({ clock }, delta) => {
    if (!explorer.current) return
    const nextJump = advanceDoubleJump(jump.current, jumpQueued.current, delta, abilities.includes('mecha'))
    if (jumpQueued.current && jump.current.jumps === 0) playGameCue('jump')
    if (nextJump.didDoubleJump) playGameCue('doubleJump')
    if (nextJump.didDoubleJump) { doubleSparkAge.current = 0; onAbility?.('jump', [explorer.current.position.x, 0, explorer.current.position.z]) }
    jump.current = nextJump.state
    jumpStage.current = jump.current.jumps
    doubleSparkAge.current += delta
    if (doubleSpark.current) { doubleSpark.current.visible = doubleSparkAge.current < 0.45; doubleSpark.current.scale.setScalar(0.5 + doubleSparkAge.current * 4) }
    jumpQueued.current = false
    pulseAge.current += delta
    if (pulse.current) {
      pulse.current.visible = pulseAge.current < 0.6
      pulse.current.position.z = 0.6 + pulseAge.current * 5
      pulse.current.scale.setScalar(1 + pulseAge.current)
    }
    explorer.current.position.y = -0.7 + jump.current.height
    const input = movementFromKeys(pressedKeys.current)
    const orbitTarget = (controls as OrbitControlsImpl | null)?.target
    const direction = steer(input, camera, orbitTarget?.x ?? explorer.current.position.x, orbitTarget?.z ?? explorer.current.position.z, explorer.current.rotation.y, delta)
    const running = abilities.includes('neon') && (pressedKeys.current.has('ShiftLeft') || pressedKeys.current.has('ShiftRight')) && Boolean(direction[0] || direction[2])
    runningMotion.current = running
    velocity.current = smoothVelocity(velocity.current, direction, delta, running ? 5.4 : 2.7)
    const [x, , z] = velocity.current
    moving.current = Math.hypot(x, z) > 0.15
    stepAge.current += delta
    if (moving.current && jump.current.height === 0 && stepAge.current > (running ? 0.3 : 0.48)) { playGameCue('step'); stepAge.current = 0 }
    if (moving.current) {
      const next = moveExplorer([explorer.current.position.x, 0, explorer.current.position.z], velocity.current, delta, collisionZone)
      explorer.current.position.x = next[0]
      explorer.current.position.z = next[2]
      if (running) onAbility?.('run', next)
      if (direction[0] || direction[2]) explorer.current.rotation.y = smoothTurn(explorer.current.rotation.y, Math.atan2(direction[0], direction[2]), delta)
      onMove?.(next)
    }
    const orbit = controls as OrbitControlsImpl | null
    if (orbit) followExplorer(camera.position, orbit.target, cameraTarget.current.set(explorer.current.position.x, 0.35 + jump.current.height, explorer.current.position.z))
  })

  return (
    <group ref={explorer} position={initialPosition} rotation={[0, Math.PI, 0]} scale={1.08}>
      <group position={[0, 0.55, 0]}>
        <group ref={pulse} visible={false} position={[0, 0.7, 0.6]}><mesh><sphereGeometry args={[0.22, 16, 12]} /><meshBasicMaterial color="#66ffd8" /></mesh><pointLight color="#66ffd8" intensity={6} distance={3} /></group>
        <VrmLumi moving={moving} running={runningMotion} jumpStage={jumpStage} celebrating={celebrating} />
        <group ref={doubleSpark} visible={false} position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}><mesh><torusGeometry args={[0.55, 0.06, 12, 48]} /><meshBasicMaterial color="#88fff1" transparent opacity={0.85} /></mesh></group>
        <mesh position={[0, -1.48, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.58, 0.67, 40]} /><meshBasicMaterial color="#b486ff" transparent opacity={0.78} /></mesh>
        <pointLight position={[0, 0.35, 0.25]} color="#7cecff" intensity={1.1} distance={3.5} />
        <Text position={[0, 1.9, 0]} fontSize={0.13} color="#d8faff" anchorX="center">LUMI · EXPLORADORA</Text>
      </group>
    </group>
  )
}
