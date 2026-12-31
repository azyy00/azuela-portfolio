import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react'

import { services } from '../content/content'
import { SectionHeading } from './ui/section-heading'

const posters = import.meta.glob('../assets/edits/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const videos = import.meta.glob('../assets/edits/*.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

const clips = services.clips.map((c) => ({
  ...c,
  poster: posters[`../assets/edits/${c.id}.jpg`]!,
  video: videos[`../assets/edits/${c.id}.mp4`]!,
}))

/** Full-size player with sound, opened from a card. */
function Player({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (d: number) => void }) {
  const close = useRef<HTMLButtonElement>(null)
  const clip = clips[index]!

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
    <div className="svc-player" role="dialog" aria-modal="true" aria-label={clip.title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="svc-player__inner">
        <div className="svc-player__bar">
          <div>
            <p className="svc-player__tag">{clip.tag}</p>
            <p className="svc-player__title">{clip.title}</p>
          </div>
          <button ref={close} type="button" className="svc-player__close" aria-label="Close video" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <video key={clip.id} className="svc-player__video" src={clip.video} poster={clip.poster} controls autoPlay playsInline />
        <div className="svc-player__nav">
          <button type="button" onClick={() => onStep(-1)}>
            <ChevronLeft aria-hidden="true" /> Previous
          </button>
          <span className="svc-player__count">
            {index + 1} of {clips.length}
          </span>
          <button type="button" onClick={() => onStep(1)}>
            Next <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** A poster that plays a silent preview while hovered; click opens the player. */
function EditCard({ clip, onOpen }: { clip: (typeof clips)[number]; onOpen: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const preview = (on: boolean) => {
    const v = video.current
    if (!v) return
    if (on) v.play().catch(() => {})
    else {
      v.pause()
      v.currentTime = 0
    }
  }

  return (
    <li className="edit-card">
      <button
        type="button"
        className="edit-card__media"
        aria-label={`Play ${clip.title}`}
        onClick={onOpen}
        onMouseEnter={() => preview(true)}
        onMouseLeave={() => preview(false)}
      >
        <video ref={video} src={clip.video} poster={clip.poster} muted loop playsInline preload="none" />
        <span className="edit-card__play" aria-hidden="true">
          <Play />
        </span>
      </button>
      <p className="edit-card__title">{clip.title}</p>
      <p className="edit-card__tag">{clip.tag}</p>
    </li>
  )
}

export function Services() {
  const [open, setOpen] = useState<number | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + clips.length) % clips.length)), [])

  return (
    <section id="services" className="brand-section brand-section--services">
      <div className="brand-shell">
        <SectionHeading heading="Services" note={services.note} />

        <ul className="svc-offers" aria-label="What I offer">
          {services.offers.map((o) => (
            <li key={o.title}>{o.title}</li>
          ))}
        </ul>

        <ul className="edit-grid">
          {clips.map((clip, i) => (
            <EditCard key={clip.id} clip={clip} onOpen={() => setOpen(i)} />
          ))}
        </ul>
      </div>

      {open !== null ? <Player index={open} onClose={close} onStep={step} /> : null}
    </section>
  )
}
