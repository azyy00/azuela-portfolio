import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { site } from '../content/content'
import { GlassButtonLink } from './ui/glass-button'
import cutoutSrc from '../assets/hero-portrait-cutout.webp'

const HeroStack3D = lazy(() => import('./ui/hero-stack-3d'))

const ease = [0.16, 1, 0.3, 1] as const
const NAME_WORDS = ['Anthony', 'Azuela']

/**
 * A yellow disc behind the head, the name set enormous, 3D tech logos popping
 * up on both sides, and the cut-out portrait in front of it all.
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 90])
  const portraitScale = useTransform(scrollYProgress, [0, 1], [1, 1.05])
  const nameY = useTransform(scrollYProgress, [0, 1], [0, 140])
  const copyOpacity = useTransform(scrollYProgress, [0, 0.82], [1, 0.28])

  const portraitStyle = reduced ? undefined : { y: portraitY, scale: portraitScale }

  // The 3D logos load after first paint and stop rendering once scrolled away.
  const [mounted, setMounted] = useState(false)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    const el = sectionRef.current
    const io = el ? new IntersectionObserver(([e]) => setInView(e!.isIntersecting)) : null
    if (el) io!.observe(el)
    return () => {
      cancelAnimationFrame(id)
      io?.disconnect()
    }
  }, [])

  return (
    <section id="top" ref={sectionRef} className="home-hero relative overflow-hidden">
      <motion.div
        className="hero-disc"
        aria-hidden="true"
        initial={reduced ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease, delay: 0.1 }}
      />

      <motion.h1
        className="hero-name"
        aria-label={site.name}
        style={reduced ? undefined : { y: nameY, opacity: copyOpacity }}
      >
        {NAME_WORDS.map((word, i) => (
          <span key={word} className="hero-name__clip" aria-hidden="true">
            <motion.span
              className="hero-name__word"
              initial={{ y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 1.1, ease, delay: 0.15 + i * 0.1 }}
            >
              {word}
            </motion.span>
          </span>
        ))}
      </motion.h1>

      <div className="hero-stack" aria-hidden="true">
        {mounted ? (
          <Suspense fallback={null}>
            <HeroStack3D active={inView} />
          </Suspense>
        ) : null}
      </div>

      <motion.div className="hero-portrait" style={portraitStyle} aria-hidden="true">
        <img className="hero-portrait__img" src={cutoutSrc} alt="" draggable={false} />
      </motion.div>

      <motion.div
        className="hero-actions"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease, delay: 0.7 }}
      >
        <GlassButtonLink href="#work" variant="accent" contentClassName="flex items-center gap-2">
          View work
          <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
        </GlassButtonLink>
        <GlassButtonLink href="#contact" variant="ghost" contentClassName="flex items-center gap-2">
          Start a project
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </GlassButtonLink>
      </motion.div>
    </section>
  )
}
