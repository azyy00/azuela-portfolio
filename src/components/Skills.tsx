import { skills } from '../content/content'
import { BrandIcon, brandIcon, skillColor, skillIcon } from '../lib/skillIcons'
import { SectionHeading } from './ui/section-heading'

export function Skills() {
  return (
    <section id="skills" className="brand-section brand-section--skills">
      <div className="brand-shell">
        <SectionHeading
          heading={
            <>
              What I <em className="sh-accent">work</em> in
            </>
          }
          note={skills.note}
        />

        <div className="stack">
          {skills.groups.map((group) => (
            <div key={group.label} className="stack__group">
              <h3 className="stack__label">{group.label}</h3>
              <ul className="stack__list">
                {group.items.map((item) => {
                  const Icon = skillIcon(item)
                  const brand = brandIcon(item)
                  return (
                    <li key={item}>
                      {brand ? (
                        <BrandIcon icon={brand} />
                      ) : (
                        <Icon style={{ color: skillColor(item) }} aria-hidden="true" />
                      )}
                      {item}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
