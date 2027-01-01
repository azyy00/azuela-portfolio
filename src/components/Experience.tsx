import { motion, useReducedMotion } from 'motion/react'

import { experience } from '../content/content'
import { SectionHeading } from './ui/section-heading'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Mar 2025" → months since year 0, or null for "Present". */
function toMonth(label: string) {
  const [mon, year] = label.trim().split(/\s+/)
  const m = MONTHS.indexOf(mon ?? '')
  return m < 0 || !year ? null : Number(year) * 12 + m
}

/** How long a period like "Aug 2025 - Present" or "Jul 2024" lasted, e.g. "1 yr 3 mos". */
function duration(period: string) {
  const [from = '', to] = period.split(/\s+-\s+/)
  const now = new Date()
  const start = toMonth(from) ?? 0
  const end = to === undefined ? start : (toMonth(to) ?? now.getFullYear() * 12 + now.getMonth())
  const total = Math.max(1, end - start + 1)
  const yrs = Math.floor(total / 12)
  const mos = total % 12
  return [yrs && `${yrs} yr${yrs > 1 ? 's' : ''}`, mos && `${mos} mo${mos > 1 ? 's' : ''}`].filter(Boolean).join(' ')
}

export function Experience() {
  const reduced = useReducedMotion()

  return (
    <section id="experience" className="brand-section brand-section--experience">
      <div className="brand-shell">
        <SectionHeading
          heading={
            <>
              Work <em className="sh-accent">Experience</em>
            </>
          }
          note={experience.note}
          aside={
            <div className="xp-education">
              <p className="xp-education__label">{experience.education.label}</p>
              <p className="xp-education__degree">{experience.education.degree}</p>
              <p className="xp-education__school">{experience.education.school}</p>
              <p className="xp-education__year">{experience.education.year}</p>
            </div>
          }
        />

        <ul className="xp-grid">
          {experience.roles.map((role, i) => {
            const badge = role.status ?? (/present/i.test(role.period) ? 'Current' : null)
            return (
              <motion.li
                key={`${role.org}-${role.title}`}
                className="xp-card"
                initial={reduced ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -10% 0px' }}
                transition={{ duration: 0.6, delay: (i % 2) * 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="xp-card__head">
                  <img src={role.logo} alt="" className="xp-card__logo" loading="lazy" />
                  <div className="min-w-0">
                    <h3 className="xp-card__title">{role.title}</h3>
                    <p className="xp-card__org">{role.org}</p>
                  </div>
                  {badge ? <span className={role.status ? 'xp-card__now xp-card__now--reserve' : 'xp-card__now'}>{badge}</span> : null}
                </div>
                <p className="xp-card__when">
                  {role.period} · {duration(role.period)}
                </p>
                <p className="xp-card__body">{role.body}</p>
              </motion.li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
