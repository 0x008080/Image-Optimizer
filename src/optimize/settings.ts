// Pure helpers shared by the UI and the worker. No DOM or WASM here, so it's unit-testable.

export type Format = 'webp' | 'avif' | 'jpeg' | 'png'

export type Settings = {
  format: Format
  /** 1–100. Ignored for PNG, which is always lossless. */
  quality: number
  /** Longest allowed width / height in pixels; null means no limit. */
  maxWidth: number | null
  maxHeight: number | null
}

export const DEFAULT_SETTINGS: Settings = { format: 'webp', quality: 75, maxWidth: null, maxHeight: null }

export const FORMATS: Record<Format, { label: string; ext: string; mime: string; hint: string }> = {
  webp: { label: 'WebP', ext: 'webp', mime: 'image/webp', hint: 'Small and supported everywhere. The safe default.' },
  avif: { label: 'AVIF', ext: 'avif', mime: 'image/avif', hint: 'Smallest files, but slow to encode.' },
  jpeg: { label: 'JPEG', ext: 'jpg', mime: 'image/jpeg', hint: 'Works anywhere. No transparency (filled with white).' },
  png: { label: 'PNG', ext: 'png', mime: 'image/png', hint: 'Lossless. Best for screenshots, icons and pixel art.' },
}

/** Scale (width, height) down to fit inside the limits, keeping the aspect ratio. Never scales up. */
export function fitWithin(
  width: number,
  height: number,
  maxWidth: number | null,
  maxHeight: number | null,
): { width: number; height: number } {
  const scale = Math.min(1, maxWidth ? maxWidth / width : 1, maxHeight ? maxHeight / height : 1)
  if (scale === 1) return { width, height }
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** "holiday.photo.PNG" → "holiday.photo.webp" */
export function outputName(name: string, format: Format): string {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  return `${base}.${FORMATS[format].ext}`
}

/** Make file names unique for a zip: a.webp, a (2).webp, a (3).webp … (case-insensitive, like Windows). */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>()
  return names.map((name) => {
    const dot = name.lastIndexOf('.')
    const base = dot > 0 ? name.slice(0, dot) : name
    const ext = dot > 0 ? name.slice(dot) : ''
    let candidate = name
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base} (${n})${ext}`
    used.add(candidate.toLowerCase())
    return candidate
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 2 : 1)} MB`
}

/** Size change as a signed whole percentage: 1000 → 250 gives -75. */
export function percentChange(before: number, after: number): number {
  if (before === 0) return 0
  return Math.round(((after - before) / before) * 100)
}

/** Parse a "max size" text field: blank or invalid → no limit. */
export function parseLimit(text: string): number | null {
  const n = Math.floor(Number(text))
  return text.trim() && Number.isFinite(n) && n > 0 ? n : null
}
