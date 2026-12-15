import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, DoubleSide, type ShaderMaterial } from 'three'
import { useReducedMotion } from './motionPreference'

// El vértice conserva la geometría del portal y entrega sus coordenadas UV.
const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

// El fragmento dibuja espirales de energía cuyo movimiento depende del tiempo.
const fragmentShader = `
uniform float uTime;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float radius = length(p);
  float angle = atan(p.y, p.x);
  float spiral = 0.5 + 0.5 * sin(angle * 4.0 - radius * 12.0 + uTime * 1.8);
  float rings = 0.5 + 0.5 * sin(radius * 20.0 - uTime * 2.5);
  float glow = (1.0 - smoothstep(0.15, 1.0, radius));
  vec3 color = mix(uPrimary, uSecondary, spiral * 0.7 + rings * 0.3);
  color += uSecondary * glow * 0.55;
  gl_FragColor = vec4(color, uOpacity * (0.35 + spiral * 0.4 + glow * 0.25));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Props = { primary: string; secondary: string; opacity: number }

export function PortalShader({ primary, secondary, opacity }: Props) {
  const reducedMotion = useReducedMotion()
  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uPrimary: { value: new Color(primary) },
    uSecondary: { value: new Color(secondary) },
    uOpacity: { value: opacity },
  }), [primary, secondary, opacity])
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime })
  return <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} side={DoubleSide} />
}

