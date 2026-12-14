/// <reference lib="webworker" />
// Runs off the main thread: decode → (resize) → encode. Each codec is a WASM module,
// imported only when first needed so you only download the encoders you use.
import { fitWithin, type Settings } from './settings'

export type JobRequest = { id: number; file: Blob; settings: Settings }
export type JobResult =
  | {
      id: number
      ok: true
      buffer: ArrayBuffer
      width: number
      height: number
      sourceWidth: number
      sourceHeight: number
    }
  | { id: number; ok: false; error: string }

declare const self: DedicatedWorkerGlobalScope

self.onmessage = async ({ data }: MessageEvent<JobRequest>) => {
  try {
    const result = await optimise(data)
    self.postMessage(result, [result.buffer])
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    self.postMessage({ id: data.id, ok: false, error } satisfies JobResult)
  }
}

async function optimise({ id, file, settings }: JobRequest) {
  let bitmap: ImageBitmap
  try {
    // The browser's own decoder: handles PNG, JPEG, WebP, AVIF, GIF (first frame), BMP,
    // and applies the EXIF orientation so phone photos come out the right way up.
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Can’t read this image (unsupported format or damaged file).')
  }

  const sourceWidth = bitmap.width
  const sourceHeight = bitmap.height
  const canvas = new OffscreenCanvas(sourceWidth, sourceHeight)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas isn’t available in this browser.')
  if (settings.format === 'jpeg') {
    // JPEG has no transparency: put see-through pixels on white rather than black.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, sourceWidth, sourceHeight)
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  let pixels = ctx.getImageData(0, 0, sourceWidth, sourceHeight)

  const target = fitWithin(sourceWidth, sourceHeight, settings.maxWidth, settings.maxHeight)
  if (target.width !== sourceWidth || target.height !== sourceHeight) {
    const { default: resize } = await import('@jsquash/resize')
    pixels = await resize(pixels, { ...target, method: 'lanczos3' })
  }

  const buffer = await encode(pixels, settings)
  return { id, ok: true as const, buffer, ...target, sourceWidth, sourceHeight }
}

async function encode(pixels: ImageData, { format, quality }: Settings): Promise<ArrayBuffer> {
  switch (format) {
    case 'webp': {
      const { default: encode } = await import('@jsquash/webp/encode.js')
      return encode(pixels, { quality })
    }
    case 'avif': {
      const { default: encode } = await import('@jsquash/avif/encode.js')
      // Speed 6 of 0–10: a reasonable balance; lower is smaller but much slower.
      return encode(pixels, { quality, speed: 6 })
    }
    case 'jpeg': {
      const { default: encode } = await import('@jsquash/jpeg/encode.js')
      return encode(pixels, { quality })
    }
    case 'png': {
      const { optimise } = await import('@jsquash/oxipng')
      return optimise(pixels, { level: 2 })
    }
  }
}
