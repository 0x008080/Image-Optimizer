import { useState } from 'react'
import { zipSync } from 'fflate'
import type { Item } from '../App'
import { formatBytes, outputName, percentChange, uniqueNames } from '../optimize/settings'

type Props = { items: Item[]; onClear: () => void }

/** Totals for the batch, plus Download all / Clear. */
export function Summary({ items, onClear }: Props) {
  const [zipping, setZipping] = useState(false)
  const done = items.filter((i) => i.status === 'done' && i.result?.url)
  const pending = items.filter((i) => i.status === 'queued' || i.status === 'working').length
  const before = done.reduce((sum, i) => sum + i.file.size, 0)
  const after = done.reduce((sum, i) => sum + i.result!.blob.size, 0)
  const change = percentChange(before, after)

  async function downloadAll() {
    if (done.length === 1) {
      const [item] = done
      return save(item.result!.blob, outputName(item.file.name, item.result!.format))
    }
    setZipping(true)
    try {
      const names = uniqueNames(done.map((i) => outputName(i.file.name, i.result!.format)))
      const files: Record<string, Uint8Array> = {}
      await Promise.all(
        done.map(async (item, n) => {
          files[names[n]] = new Uint8Array(await item.result!.blob.arrayBuffer())
        }),
      )
      // level 0: the images are already compressed, so zipping them again only costs time.
      const zip = zipSync(files, { level: 0 })
      save(new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), 'optimized-images.zip')
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="panel summary">
      <div className="summary-stats" aria-live="polite">
        <span>
          {done.length} of {items.length} done{pending > 0 && <span className="spinner" aria-hidden="true" />}
        </span>
        {done.length > 0 && (
          <span>
            {formatBytes(before)} → <strong>{formatBytes(after)}</strong>{' '}
            <span className={change <= 0 ? 'badge saved' : 'badge grew'}>
              {change <= 0 ? `−${-change}%` : `+${change}%`}
            </span>
          </span>
        )}
      </div>
      <div className="summary-actions">
        <button type="button" className="button primary" disabled={!done.length || pending > 0 || zipping} onClick={downloadAll}>
          {zipping ? 'Zipping…' : done.length > 1 ? 'Download all (.zip)' : 'Download'}
        </button>
        <button type="button" className="button" onClick={onClear}>
          Clear
        </button>
      </div>
    </div>
  )
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
