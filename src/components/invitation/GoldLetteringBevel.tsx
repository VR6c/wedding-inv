export function GoldLetteringBevel() {
  return (
    <svg aria-hidden="true" focusable="false" className="absolute" width="0" height="0">
      <filter id="invitation-gold-bevel" colorInterpolationFilters="sRGB">
        {/* Light and shade stay inside the original glyph shape. */}
        <feGaussianBlur in="SourceAlpha" stdDeviation="0.4" result="bevelSurface" />
        <feOffset in="bevelSurface" dx="-0.45" dy="-0.6" result="shiftedSurface" />
        <feComposite in="SourceAlpha" in2="shiftedSurface" operator="out" result="shadeMask" />
        <feFlood floodColor="#a75700" floodOpacity="0.5" />
        <feComposite in2="shadeMask" operator="in" />
        <feComposite in2="SourceGraphic" operator="atop" result="shadedGold" />
        <feSpecularLighting
          in="bevelSurface"
          surfaceScale="1.2"
          specularConstant="0.42"
          specularExponent="12"
          lightingColor="#fff6ab"
        >
          <feDistantLight azimuth="225" elevation="52" />
        </feSpecularLighting>
        <feComposite in2="shadedGold" operator="atop" />
      </filter>
    </svg>
  )
}
