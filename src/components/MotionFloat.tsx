import { Float } from '@react-three/drei'
import type { ComponentProps } from 'react'
import { useReducedMotion } from './motionPreference'

export function MotionFloat(props: ComponentProps<typeof Float>) {
  const reduced = useReducedMotion()
  return <Float {...props} speed={reduced ? 0 : props.speed} floatIntensity={reduced ? 0 : props.floatIntensity} rotationIntensity={reduced ? 0 : props.rotationIntensity} />
}
