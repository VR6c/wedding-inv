/**
 * Compresses an uploaded image in the browser to WebP (with JPEG fallback)
 * to keep Cambodian mobile page loads fast and bandwidth-friendly.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1800,
  quality = 0.84
): Promise<{ blob: Blob; extension: string; width: number; height: number }> {
  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Unable to decode image file.'))
      el.src = bitmapUrl
    })

    let targetW = img.naturalWidth
    let targetH = img.naturalHeight

    if (targetW > maxDimension || targetH > maxDimension) {
      if (targetW >= targetH) {
        targetH = Math.round((targetH / targetW) * maxDimension)
        targetW = maxDimension
      } else {
        targetW = Math.round((targetW / targetH) * maxDimension)
        targetH = maxDimension
      }
    }

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.')
    }
    ctx.drawImage(img, 0, 0, targetW, targetH)

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality)
    )
    if (webpBlob && webpBlob.size > 0) {
      return { blob: webpBlob, extension: 'webp', width: targetW, height: targetH }
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    )
    if (!jpegBlob) {
      throw new Error('Image compression failed.')
    }
    return { blob: jpegBlob, extension: 'jpg', width: targetW, height: targetH }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

export function validateUploadFile(
  file: File,
  kind: 'image' | 'video' | 'audio'
): { valid: boolean; error?: string } {
  const maxMb = kind === 'image' ? 10 : kind === 'video' ? 50 : 20
  const maxBytes = maxMb * 1024 * 1024

  if (file.size > maxBytes) {
    return { valid: false, error: `File exceeds maximum allowed size (${maxMb} MB).` }
  }

  const allowedTypes: Record<'image' | 'video' | 'audio', string[]> = {
    image: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    video: ['video/mp4', 'video/webm', 'video/quicktime'],
    audio: ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav'],
  }

  if (file.type && !allowedTypes[kind].includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported ${kind} format (${file.type}).`,
    }
  }

  return { valid: true }
}
