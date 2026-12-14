import { useEffect, useRef, useState } from 'react'
import type { Item } from '../App'
import { FORMATS, formatBytes } from '../optimize/settings'

type Props = { item: Item; onClose: () => void }

/** Before/after slider: the optimised image on top, clipped to the right of the handle. */
export function CompareDialog({ item, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [split, setSplit] = useState(50)
  const result = item.result!

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="compare"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close() // click on the backdrop
      }}
    >
      <div className="compare-head">
        <span>
          Original <strong>{formatBytes(item.file.size)}</strong>
        </span>
        <span className="compare-name">{item.file.name}</span>
        <span>
          {FORMATS[result.format].label} <strong>{formatBytes(result.blob.size)}</strong>
        </span>
        <button type="button" className="icon-button" onClick={() => ref.current?.close()} aria-label="Close">
          ×
        </button>
      </div>
      <div className="compare-stage" style={{ aspectRatio: `${result.sourceWidth} / ${result.sourceHeight}` }}>
        <img src={item.sourceUrl} alt="Original" />
        <img src={result.url} alt="Optimised" style={{ clipPath: `inset(0 0 0 ${split}%)` }} />
        <div className="compare-handle" style={{ left: `${split}%` }} aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          step={0.1}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Drag to compare original and optimised"
        />
      </div>
      <p className="hint">Drag across the image to compare. Resized images are shown at the same size as the original.</p>
    </dialog>
  )
}
