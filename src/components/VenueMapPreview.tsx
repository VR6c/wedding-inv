import { useEffect, useRef, useState } from 'react'

export function VenueMapPreview({ src }: { src: string }) {
  const [preview, setPreview] = useState(src)

  // Avoid reloading the map for every keystroke in the venue editor.
  useEffect(() => {
    if (preview === src) return
    const timer = window.setTimeout(() => setPreview(src), 500)
    return () => window.clearTimeout(timer)
  }, [preview, src])

  // Google's embed lays itself out once at load, so remount it whenever its frame settles on a new size.
  const frameRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    let timer: number | undefined
    const measure = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const width = Math.round(el.clientWidth)
        const height = Math.round(el.clientHeight)
        setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
      }, 250)
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('orientationchange', measure)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(el)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', measure)
      window.removeEventListener('orientationchange', measure)
      observer?.disconnect()
    }
  }, [])

  return (
    <div ref={frameRef} className="absolute inset-0">
      {size.width > 0 && (
        <iframe
          key={`${preview}@${size.width}x${size.height}`}
          title="Wedding venue map"
          src={preview}
          width={size.width}
          height={size.height}
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          className="block border-0"
          style={{ width: size.width, height: size.height }}
        />
      )}
    </div>
  )
}
