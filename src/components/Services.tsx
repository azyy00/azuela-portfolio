import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from 'motion/react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'

import { services } from '../content/content'
import { GlassButtonLink } from './ui/glass-button'
import { SectionHeading } from './ui/section-heading'
import type { ReelClip } from './ui/edit-reel'

// three.js and the reel load only when the section comes near the viewport.
const EditReel = lazy(() => import('./ui/edit-reel'))

const posters = import.meta.glob('../assets/edits/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const videos = import.meta.glob('../assets/edits/*.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

const clips: ReelClip[] = services.clips.map((c) => ({
  id: c.id,
  title: c.title,
  poster: posters[`../assets/edits/${c.id}.jpg`]!,
  video: videos[`../assets/edits/${c.id}.mp4`]!,
}))

/** True once the element comes within `margin` of the viewport, and whether it is on screen now. */
function useViewport(margin: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      setVisible(true)
      return
    }
    const nearIo = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: margin })
    const visIo = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting))
    nearIo.observe(el)
    visIo.observe(el)
    return () => {
      nearIo.disconnect()
      visIo.disconnect()
    }
  }, [margin])
  return [ref, near, visible] as const
}

function Player({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (d: number) => void }) {
  const close = useRef<HTMLButtonElement>(null)
  const clip = clips[index]!
  const meta = services.clips[index]!

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose, onStep])

  return createPortal(
    <div className="svc-player" role="dialog" aria-modal="true" aria-label={meta.title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="svc-player__inner">
        <div className="svc-player__bar">
          <div>
            <p className="meta">{meta.tag}</p>
            <p className="svc-player__title">{meta.title}</p>
          </div>
          <button ref={close} type="button" className="svc-player__close" aria-label="Close video" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <video key={clip.id} className="svc-player__video" src={clip.video} poster={clip.poster} controls autoPlay playsInline />
        <div className="svc-player__nav">
          <button type="button" onClick={() => onStep(-1)} aria-label="Previous edit">
            <ChevronLeft aria-hidden="true" /> Previous
          </button>
          <span className="meta">
            {String(index + 1).padStart(2, '0')} / {String(clips.length).padStart(2, '0')}
          </span>
          <button type="button" onClick={() => onStep(1)} aria-label="Next edit">
            Next <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function Services() {
  const reduced = !!useReducedMotion()
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [reelRef, near, visible] = useViewport('600px 0px')

  const select = useCallback((i: number) => setActive(i), [])
  const watch = useCallback((i: number) => setOpen(i), [])
  const close = useCallback(() => setOpen(null), [])
  const stepOpen = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + clips.length) % clips.length)), [])

  return (
    <section id="services" className="brand-section brand-section--services">
      <div className="brand-shell">
        <SectionHeading
          index="01"
          signal="Video editing"
          heading={
            <>
              My <em className="sh-accent">Services</em>
            </>
          }
          note={services.note}
          aside={<span className="meta">{clips.length} before / after edits</span>}
        />

        <div className="svc-layout">
          <div className="svc-copy">
            <ul className="svc-offers">
              {services.offers.map((o, i) => (
                <li key={o.title}>
                  <span className="svc-offers__n">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="svc-offers__title">{o.title}</p>
                    <p className="svc-offers__body">{o.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <GlassButtonLink href="#contact" variant="accent" contentClassName="flex items-center gap-2">
              Start a project
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </GlassButtonLink>
          </div>

          <div className="svc-stage">
            <div ref={reelRef} className="svc-reel">
              {near ? (
                <Suspense fallback={<img className="svc-reel__fallback" src={clips[active]!.poster} alt="" />}>
                  <EditReel clips={clips} active={active} visible={visible} reduced={reduced} onSelect={select} onOpen={watch} />
                </Suspense>
              ) : null}
              <p className="svc-reel__hint meta" aria-hidden="true">
                Drag to spin · click to watch
              </p>
            </div>

            <div className="svc-now">
              <div className="min-w-0">
                <p className="meta">{services.clips[active]!.tag}</p>
                <p className="svc-now__title">{services.clips[active]!.title}</p>
              </div>
              <button type="button" className="svc-now__play" onClick={() => watch(active)}>
                <Play aria-hidden="true" /> Watch with sound
              </button>
            </div>

            <ol className="svc-clips" aria-label="Sample edits">
              {services.clips.map((c, i) => (
                <li key={c.id}>
                  <button type="button" aria-pressed={i === active} onClick={() => select(i)}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {c.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {open !== null ? <Player index={open} onClose={close} onStep={stepOpen} /> : null}
    </section>
  )
}
