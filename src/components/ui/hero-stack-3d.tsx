import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import {
  siFigma,
  siFramer,
  siNextdotjs,
  siNodedotjs,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVite,
  type SimpleIcon,
} from 'simple-icons'

/**
 * Extruded brand logos that pop up on both sides of the hero portrait and then
 * float, leaning a little toward the pointer. Positions are fractions of the
 * canvas: x from -1 (left edge) to 1 (right edge), y from -1 (bottom) to 1 (top).
 */
type Slot = { icon: SimpleIcon; x: number; y: number; size: number; delay: number; mobile?: boolean }

const SLOTS: Slot[] = [
  { icon: siReact, x: -0.78, y: 0.55, size: 1.15, delay: 0.55, mobile: true },
  { icon: siTypescript, x: -0.5, y: 0.72, size: 0.8, delay: 0.75 },
  { icon: siNextdotjs, x: -0.86, y: -0.05, size: 0.9, delay: 0.95, mobile: true },
  { icon: siTailwindcss, x: -0.55, y: -0.42, size: 1, delay: 1.1, mobile: true },
  { icon: siFigma, x: -0.8, y: -0.72, size: 0.75, delay: 1.25 },
  { icon: siNodedotjs, x: 0.78, y: 0.58, size: 1.1, delay: 0.65, mobile: true },
  { icon: siVite, x: 0.5, y: 0.74, size: 0.8, delay: 0.85 },
  { icon: siSupabase, x: 0.86, y: -0.02, size: 0.9, delay: 1.0, mobile: true },
  { icon: siFramer, x: 0.56, y: -0.44, size: 0.95, delay: 1.15, mobile: true },
  { icon: siVercel, x: 0.8, y: -0.74, size: 0.7, delay: 1.3 },
]

/** Brand marks that are near-black read as the site ink instead. */
function brandColor(hex: string) {
  const n = parseInt(hex, 16)
  const luma = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)
  return luma < 40 ? '#141414' : `#${hex}`
}

function useIconGeometry(icon: SimpleIcon) {
  return useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${icon.path}"/></svg>`
    const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p))
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: 4,
      bevelEnabled: true,
      bevelThickness: 0.6,
      bevelSize: 0.35,
      bevelSegments: 3,
      curveSegments: 10,
    })
    geo.center()
    // SVG's y axis points down; flip it and scale the 24-unit box to 1.
    geo.scale(1 / 24, -1 / 24, 1 / 24)
    geo.computeVertexNormals()
    return geo
  }, [icon])
}

const pointer = { x: 0, y: 0 }

function Logo({ slot, index, animate, mobile }: { slot: Slot; index: number; animate: boolean; mobile: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const geometry = useIconGeometry(slot.icon)
  const { viewport } = useThree()
  const start = useRef<number | null>(null)
  const color = brandColor(slot.icon.hex)

  const unit = Math.min(viewport.width, viewport.height) * (mobile ? 0.13 : 0.11)
  const x = slot.x * viewport.width * (mobile ? 0.44 : 0.46)
  const y = slot.y * viewport.height * 0.42

  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.getElapsedTime()
    if (start.current === null) start.current = t

    // Pop: overshoot then settle (easeOutBack), after the slot's delay.
    const p = animate ? Math.min(Math.max((t - start.current - slot.delay) / 0.7, 0), 1) : 1
    const c = 2.2
    const pop = p === 0 ? 0 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2)
    g.scale.setScalar(unit * slot.size * pop)

    const bob = animate ? Math.sin(t * 0.9 + index * 1.3) * unit * 0.12 : 0
    g.position.set(x, y + bob, 0)
    const sway = animate ? Math.sin(t * 0.6 + index) * 0.25 : 0
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, (slot.x < 0 ? 0.35 : -0.35) + sway + pointer.x * 0.5, 0.08)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -pointer.y * 0.35, 0.08)
  })

  return (
    <group ref={ref} scale={0}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
      </mesh>
    </group>
  )
}

export default function HeroStack3D({ active }: { active: boolean }) {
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

  const slots = mobile ? SLOTS.filter((s) => s.mobile) : SLOTS

  return (
    <Canvas
      className="hero-stack__canvas"
      frameloop={active && animate ? 'always' : 'demand'}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[3, 5, 8]} intensity={2.2} />
      <directionalLight position={[-6, -2, 4]} intensity={0.6} />
      {slots.map((slot, i) => (
        <Logo key={slot.icon.slug} slot={slot} index={i} animate={animate} mobile={mobile} />
      ))}
    </Canvas>
  )
}
