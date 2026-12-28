import { KbachDivider } from '../../cultural/KbachOrnament'

interface SunsetSectionHeadingProps {
  id: string
  title: string
  subtitle: string
}

export function SunsetSectionHeading({ id, title, subtitle }: SunsetSectionHeadingProps) {
  return (
    <header className="sunset-heading" data-invitation-reveal="">
      <h2 id={id} lang="km" className="khmer-heading sunset-gold-heading invitation-gold-lettering">
        {title}
      </h2>
      <p lang="en" className="sunset-eyebrow invitation-gold-lettering">{subtitle}</p>
      <KbachDivider className="mx-auto mt-3 w-44 sm:w-60" />
    </header>
  )
}
