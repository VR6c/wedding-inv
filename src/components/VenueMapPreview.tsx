import { useEffect, useRef, useState } from 'react'

export function VenueMapPreview({ src }: { src: string }) {
  const [preview, setPreview] = useState(src)

  // Avoid reloading the map for every keystroke in the venue editor.
  useEffect(() => {
    if (preview === src) return
    const timer = window.setTimeout(() => setPreview(src), 500)
    return () => window.clearTimeout(timer)
  }, [preview, src])

  // Google's embed won't re-layout when its frame resizes (rotation, device switch), so remount it.
  const frameRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState('')
  useEffect(() => {
    const el = frameRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let timer: number | undefined
    const observer = new ResizeObserver(([entry]) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSize(`${Math.round(entry.contentRect.width)}x${Math.round(entry.contentRect.height)}`), 250)
    })
    observer.observe(el)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={frameRef} className="absolute inset-0">
    <iframe
      key={`${preview}@${size}`}
      title="Wedding venue map"
      src={preview}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      className="block size-full border-0"
    />
    </div>
  )
}
