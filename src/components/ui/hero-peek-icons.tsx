import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'

import claudeCode from '../../assets/peek/claude-code.webp'
import typescript from '../../assets/peek/typescript.webp'
import javascript from '../../assets/peek/javascript.webp'
import grok from '../../assets/peek/grok.webp'
import chatgpt from '../../assets/peek/chatgpt.webp'
import capcut from '../../assets/peek/capcut.webp'
import videoApp from '../../assets/peek/video-app.webp'

/**
 * Glossy 3D app-icon tiles peeking over the portrait's shoulders. The canvas
 * covers the same box as the portrait, so positions are fractions of that
 * box (x: 0 left → 1 right, y: 0 top → 1 bottom) and follow the shoulder line
 * at any size. Each tile rises from behind the shoulder, then idles.
 */
type Spot = {
  id: string
  src: string
  /** The tile's body colour, matched to the icon's own background. */
  body: string
  x: number
  y: number
  size: number
  tilt: [number, number, number]
  /** Position on phones; tiles without one are hidden there. */
  m?: [number, number]
}

const SPOTS: Spot[] = [
  { id: 'js', src: javascript, body: '#ffffff', x: 0.1, y: 0.765, size: 0.09, tilt: [0.15, 0.5, 0.2] },
  { id: 'ts', src: typescript, body: '#3178c6', x: 0.165, y: 0.72, size: 0.095, tilt: [0.1, 0.42, -0.12], m: [0.335, 0.715] },
  { id: 'claude', src: claudeCode, body: '#000000', x: 0.232, y: 0.672, size: 0.105, tilt: [0.2, 0.35, 0.14], m: [0.385, 0.675] },
  { id: 'grok', src: grok, body: '#ffffff', x: 0.298, y: 0.632, size: 0.09, tilt: [0.25, 0.25, -0.1] },
  { id: 'chatgpt', src: chatgpt, body: '#ffffff', x: 0.705, y: 0.64, size: 0.095, tilt: [0.2, -0.3, 0.1], m: [0.615, 0.675] },
  { id: 'capcut', src: capcut, body: '#eeeff8', x: 0.775, y: 0.69, size: 0.105, tilt: [0.12, -0.38, -0.14], m: [0.665, 0.715] },
  { id: 'video', src: videoApp, body: '#000000', x: 0.85, y: 0.745, size: 0.095, tilt: [0.15, -0.48, 0.16] },
]

const DEPTH = 0.28

function Tile({ spot }: { spot: Spot }) {
  const map = useTexture(spot.src)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return (
    <group>
      <RoundedBox args={[1, 1, DEPTH]} radius={0.2} smoothness={6}>
        <meshPhysicalMaterial color={spot.body} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.15} envMapIntensity={0.5} />
      </RoundedBox>
      {/* The icon artwork sits just in front of the tile's face. */}
      <mesh position={[0, 0, DEPTH / 2 + 0.002]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

const pointer = { x: 0, y: 0 }

function Peek({ spot, index, animate, mobile }: { spot: Spot; index: number; animate: boolean; mobile: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const { viewport } = useThree()
  const start = useRef<number | null>(null)

  const [fx, fy] = mobile && spot.m ? spot.m : [spot.x, spot.y]
  const size = spot.size * viewport.height * (mobile ? 0.8 : 1)
  const x = (fx - 0.5) * viewport.width
  const y = (0.5 - fy) * viewport.height

  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.getElapsedTime()
    if (start.current === null) start.current = t

    // Rise out from behind the shoulder (easeOutBack), one after another.
    const p = animate ? Math.min(Math.max((t - start.current - 0.7 - index * 0.1) / 0.8, 0), 1) : 1
    const c = 1.9
    const rise = p === 0 ? 0 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2)
    const bob = animate ? Math.sin(t * 1.1 + index * 1.7) * size * 0.05 : 0
    g.position.set(x, y - (1 - rise) * size * 1.2 + bob, -index * 0.01)
    g.scale.setScalar(size * (0.7 + 0.3 * Math.min(rise, 1)))

    const sway = animate ? Math.sin(t * 0.7 + index) * 0.08 : 0
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, spot.tilt[0] - pointer.y * 0.2, 0.08)
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, spot.tilt[1] + sway + pointer.x * 0.25, 0.08)
    g.rotation.z = spot.tilt[2]
  })

  return (
    <group ref={ref} scale={0}>
      <Tile spot={spot} />
    </group>
  )
}

export default function HeroPeekIcons({ active }: { active: boolean }) {
  const [animate] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [mobile, setMobile] = useState(() => window.innerWidth < 768)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    const onResize = () => setMobile(window.innerWidth < 768)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const spots = mobile ? SPOTS.filter((s) => s.m) : SPOTS

  return (
    <Canvas
      className="hero-peek__canvas"
      frameloop={active && animate ? 'always' : 'demand'}
      flat
      dpr={[1, 2]}
      camera={{ position: [0, 0, 10], fov: 30 }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={0.85} />
      <directionalLight position={[2, 4, 6]} intensity={1.1} />
      {/* Studio reflections built in code, so nothing is downloaded. */}
      <Environment resolution={256}>
        <Lightformer intensity={1.6} position={[0, 4, 4]} scale={[10, 2, 1]} />
        <Lightformer intensity={0.7} position={[-5, 0, 3]} scale={[2, 6, 1]} />
        <Lightformer intensity={0.7} position={[5, 0, 3]} scale={[2, 6, 1]} />
      </Environment>
      {spots.map((spot, i) => (
        <Peek key={spot.id} spot={spot} index={i} animate={animate} mobile={mobile} />
      ))}
    </Canvas>
  )
}
