import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { siReact, siTailwindcss, siTypescript } from 'simple-icons'

/**
 * Glossy 3D tech logos peeking over the portrait's shoulders. The canvas
 * covers the same box as the portrait, so positions are fractions of that
 * box (x: 0 left → 1 right, y: 0 top → 1 bottom) and stay on the shoulders at
 * any size. Each logo rises from behind the shoulder, then idles.
 */
type Kind = 'ts' | 'react' | 'next' | 'tailwind'
type Spot = { kind: Kind; x: number; y: number; mx: number; my: number; size: number; tilt: [number, number, number] }

const SPOTS: Spot[] = [
  { kind: 'ts', x: 0.215, y: 0.665, mx: 0.335, my: 0.715, size: 0.11, tilt: [0.1, 0.45, 0.22] },
  { kind: 'react', x: 0.3, y: 0.61, mx: 0.38, my: 0.675, size: 0.15, tilt: [0.35, 0.35, -0.1] },
  { kind: 'next', x: 0.695, y: 0.61, mx: 0.62, my: 0.675, size: 0.125, tilt: [0.15, -0.45, -0.08] },
  { kind: 'tailwind', x: 0.785, y: 0.665, mx: 0.665, my: 0.715, size: 0.12, tilt: [0.45, -0.35, 0.2] },
]

const glossy = { roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 }

function parse(path: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${path}"/></svg>`
  return new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p))
}

/** Extrudes shapes drawn in the 24-unit icon box into a 1-unit, y-up geometry. */
function extrude(shapes: THREE.Shape[], depth: number, bevel: number, center: boolean) {
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 5,
    curveSegments: 16,
  })
  if (center) geo.center()
  else geo.translate(-12, -12, 0)
  // Flip y (SVG points down) and z together so the faces keep their winding.
  geo.scale(1 / 24, -1 / 24, -1 / 24)
  if (!center) {
    geo.computeBoundingBox()
    geo.translate(0, 0, -geo.boundingBox!.min.z)
  }
  geo.computeVertexNormals()
  return geo
}

function TsLogo() {
  // The icon is a square with the letters cut out: the holes are the letters.
  const letters = useMemo(() => {
    const holes = parse(siTypescript.path).flatMap((s) => s.holes.map((h) => new THREE.Shape(h.getPoints(24))))
    return extrude(holes, 1.4, 0.3, false)
  }, [])
  return (
    <group>
      <RoundedBox args={[1, 1, 0.3]} radius={0.16} smoothness={6}>
        <meshPhysicalMaterial color="#3178c6" {...glossy} />
      </RoundedBox>
      <mesh geometry={letters} position={[0, 0, 0.14]}>
        <meshPhysicalMaterial color="#ffffff" {...glossy} />
      </mesh>
    </group>
  )
}

function NextLogo() {
  const n = useMemo(() => {
    const s = new THREE.Shape()
    // A geometric N: two stems joined by a diagonal.
    s.moveTo(-0.2, -0.24).lineTo(-0.13, -0.24).lineTo(-0.13, 0.11).lineTo(0.13, -0.24).lineTo(0.2, -0.24)
    s.lineTo(0.2, 0.24).lineTo(0.13, 0.24).lineTo(0.13, -0.11).lineTo(-0.13, 0.24).lineTo(-0.2, 0.24).lineTo(-0.2, -0.24)
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3 })
  }, [])
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.26, 64]} />
        <meshPhysicalMaterial color="#0a0a0a" {...glossy} envMapIntensity={0.25} />
      </mesh>
      <mesh geometry={n} position={[0, 0, 0.125]}>
        <meshPhysicalMaterial color="#ffffff" {...glossy} />
      </mesh>
    </group>
  )
}

function ShapeLogo({ path, color }: { path: string; color: string }) {
  const geo = useMemo(() => extrude(parse(path), 3.2, 0.9, true), [path])
  return (
    <mesh geometry={geo}>
      <meshPhysicalMaterial color={color} {...glossy} />
    </mesh>
  )
}

const pointer = { x: 0, y: 0 }

function Peek({ spot, index, animate, mobile }: { spot: Spot; index: number; animate: boolean; mobile: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const { viewport } = useThree()
  const start = useRef<number | null>(null)

  const fx = mobile ? spot.mx : spot.x
  const fy = mobile ? spot.my : spot.y
  const size = spot.size * viewport.height * (mobile ? 0.7 : 1)
  const x = (fx - 0.5) * viewport.width
  const y = (0.5 - fy) * viewport.height

  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.getElapsedTime()
    if (start.current === null) start.current = t

    // Rise out from behind the shoulder (easeOutBack), one after another.
    const p = animate ? Math.min(Math.max((t - start.current - 0.7 - index * 0.14) / 0.8, 0), 1) : 1
    const c = 1.9
    const rise = p === 0 ? 0 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2)
    const bob = animate ? Math.sin(t * 1.1 + index * 1.7) * size * 0.05 : 0
    g.position.set(x, y - (1 - rise) * size * 1.2 + bob, 0)
    g.scale.setScalar(size * (0.7 + 0.3 * Math.min(rise, 1)))

    const sway = animate ? Math.sin(t * 0.7 + index) * 0.08 : 0
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, spot.tilt[0] - pointer.y * 0.2, 0.08)
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, spot.tilt[1] + sway + pointer.x * 0.25, 0.08)
    g.rotation.z = spot.tilt[2]
  })

  return (
    <group ref={ref} scale={0}>
      {spot.kind === 'ts' ? <TsLogo /> : null}
      {spot.kind === 'next' ? <NextLogo /> : null}
      {spot.kind === 'react' ? <ShapeLogo path={siReact.path} color="#61dafb" /> : null}
      {spot.kind === 'tailwind' ? <ShapeLogo path={siTailwindcss.path} color="#06b6d4" /> : null}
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
      {SPOTS.map((spot, i) => (
        <Peek key={spot.kind} spot={spot} index={i} animate={animate} mobile={mobile} />
      ))}
    </Canvas>
  )
}
