import React from 'react'
import { GuestStatusFallback } from '../../components/invitation/GuestStatusFallback'
import { DEFAULT_WEDDING_SETTINGS } from '../../data/defaultWeddingData'

export const FallbackLandingPage: React.FC = () => {
  return <GuestStatusFallback state="no_token" settings={DEFAULT_WEDDING_SETTINGS} />
}
