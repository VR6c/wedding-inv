import React, { useId } from 'react'
import { Heart } from 'lucide-react'
import weddingCalligraphy from '../../../assets/gold-khmer-calligraphy-with-lotus-flourish.webp'
import ornatePortraitFrame from '../../../assets/isolated-ornate-gold-frame.webp'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { WeddingSettings } from '../../../types/wedding'

interface HeroSectionProps {
  settings: WeddingSettings
}

const WeddingCardParents: React.FC<{
  side: 'groom' | 'bride'
  fatherName?: string
  motherName?: string
}> = ({ side, fatherName, motherName }) => {
  const father = fatherName?.trim()
  const mother = motherName?.trim()
  if (!father && !mother) return null

  return (
    <div className={`wedding-card-parents wedding-card-${side} khmer-body font-bold`}>
      {father && <p className="invitation-gold-lettering">{father}</p>}
      {mother && <p className="invitation-gold-lettering">{mother}</p>}
    </div>
  )
}

export const HeroSection: React.FC<HeroSectionProps> = ({ settings }) => {
  const heartGradientId = useId()

  return (
    <section
      id="section-hero"
      className="wedding-card-section"
      aria-labelledby="wedding-card-title"
    >
      <div className="wedding-card" data-invitation-reveal="">
        <div>
          <h1 id="wedding-card-title" lang="km" className="wedding-card-title">
            <img
              src={weddingCalligraphy}
              alt="សិរីសួស្តី អាពាហ៍ពិពាហ៍"
              width={2172}
              height={724}
              className="h-auto w-full"
            />
          </h1>
          <div className="wedding-card-family-row">
            <WeddingCardParents
              side="groom"
              fatherName={settings.groomFatherName}
              motherName={settings.groomMotherName}
            />
            <WeddingCardParents
              side="bride"
              fatherName={settings.brideFatherName}
              motherName={settings.brideMotherName}
            />
          </div>

          <div className="wedding-card-names">
            <div className="wedding-card-person wedding-card-groom">
              <p lang="km" className="wedding-card-label invitation-gold-lettering">កូនប្រុសនាម</p>
              <h2 lang="km" className="wedding-card-name-km invitation-gold-lettering">{settings.groomNameKm}</h2>
              {settings.groomNameEn && (
                <p lang="en" className="wedding-card-name-en en-heading invitation-gold-lettering">{settings.groomNameEn}</p>
              )}
            </div>

            <span className="wedding-card-heart" aria-hidden="true">
              <Heart fill={`url(#${heartGradientId})`} stroke="#a7772c" strokeWidth={1.2}>
                <defs>
                  <linearGradient id={heartGradientId} x2="0" y2="1">
                    <stop stopColor="#fff0ae" />
                    <stop offset="0.48" stopColor="#f4cf75" />
                    <stop offset="0.54" stopColor="#dfad54" />
                    <stop offset="1" stopColor="#b67a2d" />
                  </linearGradient>
                </defs>
              </Heart>
            </span>

            <div className="wedding-card-person wedding-card-bride">
              <p lang="km" className="wedding-card-label invitation-gold-lettering">កូនស្រីនាម</p>
              <h2 lang="km" className="wedding-card-name-km invitation-gold-lettering">{settings.brideNameKm}</h2>
              {settings.brideNameEn && (
                <p lang="en" className="wedding-card-name-en en-heading invitation-gold-lettering">{settings.brideNameEn}</p>
              )}
            </div>
          </div>

          <p className="wedding-card-date">
            <span lang="km" className="invitation-gold-lettering">{settings.weddingDateDisplayKm}</span>
            <span lang="en" className="en-heading invitation-gold-lettering">{settings.weddingDateDisplayEn}</span>
          </p>
        </div>
      </div>
    </section>
  )
}

interface CoupleSectionProps {
  settings: WeddingSettings
}

// The clip extends just under the gold rails and follows their curved corners.
const portraitOpening = `
  M202 145 H864 C875 195 914 230 970 244 V1281
  C917 1295 880 1330 864 1378 H202
  C186 1330 149 1295 96 1281 V244 C152 230 191 195 202 145 Z
`
const portraitOpeningTransform = `scale(${1 / 874} ${1 / 1233}) translate(-96 -145)`

const FramedPortrait: React.FC<{ photoUrl: string; name: string }> = ({ photoUrl, name }) => {
  const clipId = useId()

  return (
    <div className="couple-portrait" role="img" aria-label={`${name} portrait`}>
      <svg className="absolute" width="0" height="0" aria-hidden="true">
        <clipPath id={clipId} clipPathUnits="objectBoundingBox">
          <path d={portraitOpening} transform={portraitOpeningTransform} />
        </clipPath>
      </svg>
      <div className="couple-portrait-opening" style={{ clipPath: `url("#${clipId}")` }}>
        {photoUrl && <img className="couple-portrait-photo size-full object-cover" src={photoUrl} alt="" />}
      </div>
      <img className="relative h-auto w-full" src={ornatePortraitFrame} alt="" width="1066" height="1475" />
    </div>
  )
}

export const CoupleSection: React.FC<CoupleSectionProps> = ({ settings }) => {
  const portraits = [
    {
      roleKm: 'កូនប្រុស',
      roleEn: 'THE GROOM',
      nameKm: settings.groomNameKm,
      nameEn: settings.groomNameEn,
      photoUrl: settings.groomPhotoUrl,
    },
    {
      roleKm: 'កូនស្រី',
      roleEn: 'THE BRIDE',
      nameKm: settings.brideNameKm,
      nameEn: settings.brideNameEn,
      photoUrl: settings.bridePhotoUrl,
    },
  ]

  return (
    <section id="section-couple" aria-labelledby="wedding-couple-title" className="sunset-section">
      <div className="mx-auto max-w-4xl">
        <SunsetSectionHeading id="wedding-couple-title" title="កូនប្រុស និង កូនស្រី" subtitle="Bride & Groom" />

        <div className="grid grid-cols-2 items-stretch gap-[clamp(0.625rem,4vw,1.5rem)] md:gap-10">
          {portraits.map((person) => (
            <article
              key={person.roleEn}
              data-invitation-reveal=""
              className="sunset-panel sunset-couple-card royal-bevel-frame flex min-w-0 flex-col items-center text-center md:p-7"
            >
              <FramedPortrait photoUrl={person.photoUrl} name={person.nameEn || person.nameKm} />

              <span className="sunset-muted-copy mt-2 inline-flex items-center rounded-full border border-royal-gold/60 px-2 py-0.5 text-xs font-medium md:mt-5 md:px-4 md:py-1 md:text-sm">
                <span className="khmer-body invitation-gold-lettering">{person.roleKm}</span>
              </span>

              <h3 className="khmer-heading sunset-gold-heading invitation-gold-lettering mt-1.5 text-[clamp(0.75rem,2.6vw,1rem)] md:mt-3 md:text-xl">
                {person.nameKm}
              </h3>
              {person.nameEn && (
                <p className="en-heading sunset-muted-copy invitation-gold-lettering mt-0.5 text-xs italic md:text-base">
                  {person.nameEn}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
