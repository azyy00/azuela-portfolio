import { ExpandableGallery } from './ui/expandable-gallery'
import { projects } from '../content/content'
import { SectionHeading } from './ui/section-heading'

export function Work() {
  return (
    <section id="work" className="brand-section brand-section--work">
      <div className="brand-shell">
        <SectionHeading
          heading={
            <>
              Real World <em className="sh-accent">Project</em>
            </>
          }
          note="Websites and apps I've built for my college, local businesses and clients."
        />

        <ExpandableGallery projects={projects} />
      </div>
    </section>
  )
}
