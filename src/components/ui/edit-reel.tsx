import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Image, useTexture } from '@react-three/drei'
import * as THREE from 'three'

export type ReelClip = { id: string; title: string; poster: string; video: string }

type EditReelProps = {
  clips: ReelClip[]
  active: number
  /** Renders and plays only while on screen. */
  visible: boolean
  reduced: boolean
  onSelect: (index: number) => void
  onOpen: (index: number) => void
}

// Vertical 9:16 panels on a ring; the active one turns to face the camera.
const PANEL_H = 2.6
const PANEL_W = (PANEL_H * 9) / 16
const RADIUS = 3.1

const wrap = (i: number, n: number) => ((i % n) + n) % n

/**
 * A 3D ring of the sample edits. The front panel plays its clip (muted) as a
 * video texture and the ring advances when it ends; the rest show posters.
 * Drag or swipe to spin, click the front panel to watch it with sound.
 */
export default function EditReel({ clips, active, visible, reduced, onSelect, onOpen }: EditReelProps) {
  const drag = useRef({ x: 0, start: 0, moved: false, down: false })
  const rotation = useRef({ target: 0, offset: 0 })
  const step = (Math.PI * 2) / clips.length

  // Keep the ring's target angle continuous so it always takes the short way round.
  const prevActive = useRef(active)
  useEffect(() => {
    const n = clips.length
    let diff = wrap(active - prevActive.current, n)
    if (diff > n / 2) diff -= n
    rotation.current.target -= diff * step
    prevActive.current = active
  }, [active, clips.length, step])

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, start: e.clientX, moved: false, down: true }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.down) return
    if (Math.abs(e.clientX - d.start) > 6) d.moved = true
    rotation.current.offset += (e.clientX - d.x) * 0.006
    d.x = e.clientX
  }
  const endDrag = () => {
    const d = drag.current
    if (!d.down) return
    d.down = false
    if (!d.moved) return
    // Snap to the panel nearest the front.
    const total = rotation.current.target + rotation.current.offset
    const steps = Math.round(-total / step)
    rotation.current.target = -steps * step
    rotation.current.offset = 0
    const next = wrap(steps, clips.length)
    prevActive.current = next
    onSelect(next)
  }

  return (
    <div
      className="edit-reel"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
    >
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        // Far enough back to see the neighbours either side, a little above so the ring reads as a ring.
        camera={{ position: [0, 0.7, RADIUS + 8], fov: 30 }}
        // Aim at the front panel so it sits centred; the ones behind rise slightly, which reads as a ring.
        onCreated={({ camera }) => camera.lookAt(0, 0, RADIUS)}
        gl={{ alpha: true, antialias: true }}
      >
        <Suspense fallback={null}>
          <Ring
            clips={clips}
            active={active}
            visible={visible}
            reduced={reduced}
            rotation={rotation}
            dragged={() => drag.current.moved}
            onSelect={onSelect}
            onOpen={onOpen}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}

function Ring({
  clips,
  active,
  visible,
  reduced,
  rotation,
  dragged,
  onSelect,
  onOpen,
}: Omit<EditReelProps, never> & {
  rotation: React.MutableRefObject<{ target: number; offset: number }>
  dragged: () => boolean
}) {
  const group = useRef<THREE.Group>(null)
  const posters = useTexture(clips.map((c) => c.poster))
  posters.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace))

  // One <video> element feeds the front panel; its source follows `active`.
  const video = useMemo(() => {
    const v = document.createElement('video')
    v.muted = true
    v.playsInline = true
    v.preload = 'auto'
    v.width = 540
    v.height = 960
    return v
  }, [])
  const videoTexture = useMemo(() => {
    const t = new THREE.VideoTexture(video)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [video])
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    setPlaying(false)
    video.src = clips[active]!.video
    const onPlaying = () => setPlaying(true)
    const onEnded = () => onSelect(wrap(active + 1, clips.length))
    video.addEventListener('playing', onPlaying)
    if (!reduced) video.addEventListener('ended', onEnded)
    return () => {
      video.removeEventListener('playing', onPlaying)
      video.removeEventListener('ended', onEnded)
    }
  }, [active, clips, onSelect, reduced, video])

  useEffect(() => {
    if (visible && !reduced) video.play().catch(() => {})
    else video.pause()
  }, [visible, reduced, active, video])

  useEffect(
    () => () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
      videoTexture.dispose()
    },
    [video, videoTexture],
  )

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const goal = rotation.current.target + rotation.current.offset
    g.rotation.y = reduced ? goal : THREE.MathUtils.damp(g.rotation.y, goal, 6, delta)
  })

  return (
    <group ref={group}>
      {clips.map((clip, i) => (
        <Panel
          key={clip.id}
          index={i}
          count={clips.length}
          texture={i === active && playing ? videoTexture : posters[i]!}
          isActive={i === active}
          reduced={reduced}
          onClick={() => {
            if (dragged()) return
            if (i === active) onOpen(i)
            else onSelect(i)
          }}
        />
      ))}
    </group>
  )
}

function Panel({
  index,
  count,
  texture,
  isActive,
  reduced,
  onClick,
}: {
  index: number
  count: number
  texture: THREE.Texture
  isActive: boolean
  reduced: boolean
  onClick: () => void
}) {
  const angle = (index / count) * Math.PI * 2
  const holder = useRef<THREE.Group>(null)
  const image = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => void (document.body.style.cursor = '')
  }, [hovered])

  useFrame((_, delta) => {
    const h = holder.current
    const material = image.current?.material as (THREE.Material & { opacity: number; grayscale: number }) | undefined
    if (!h || !material) return
    const scale = (isActive ? 1 : 0.84) + (hovered ? 0.04 : 0)
    const k = reduced ? 1 : 1 - Math.exp(-delta * 8)
    h.scale.setScalar(h.scale.x + (scale - h.scale.x) * k)
    material.opacity += ((isActive ? 1 : 0.5) - material.opacity) * k
    material.grayscale += ((isActive ? 0 : 0.6) - material.grayscale) * k
  })

  return (
    <group position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]} rotation={[0, angle, 0]}>
      <group ref={holder}>
        <Image
          ref={image}
          texture={texture}
          scale={[PANEL_W, PANEL_H]}
          radius={0.08}
          transparent
          toneMapped={false}
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
        />
      </group>
    </group>
  )
}
