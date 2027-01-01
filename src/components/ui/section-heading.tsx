import type { ReactNode } from 'react'

type SectionHeadingProps = {
  heading: ReactNode
  note?: string
  aside?: ReactNode
}

/** A plain section title with one line of context underneath. */
export function SectionHeading({ heading, note, aside }: SectionHeadingProps) {
  return (
    <header className="section-head">
      <div className="section-head__main">
        <h2 className="section-head__title">{heading}</h2>
        {note ? <p className="section-head__note">{note}</p> : null}
      </div>
      {aside ? <div className="section-head__aside">{aside}</div> : null}
    </header>
  )
}
