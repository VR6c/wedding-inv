import { useEffect, useState } from 'react'

export function VenueMapPreview({ src }: { src: string }) {
  const [preview, setPreview] = useState(src)

  // Avoid reloading the map for every keystroke in the venue editor.
  useEffect(() => {
    if (preview === src) return
    const timer = window.setTimeout(() => setPreview(src), 500)
    return () => window.clearTimeout(timer)
  }, [preview, src])

  return (
    <iframe
      key={preview}
      title="Wedding venue map"
      src={preview}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      className="block size-full border-0"
    />
  )
}
