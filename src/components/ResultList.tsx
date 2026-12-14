import type { Item } from '../App'
import { formatBytes, outputName, percentChange } from '../optimize/settings'

type Props = {
  items: Item[]
  onCompare: (id: number) => void
  onRemove: (id: number) => void
}

export function ResultList({ items, onCompare, onRemove }: Props) {
  return (
    <ul className="results">
      {items.map((item) => (
        <ResultRow key={item.id} item={item} onCompare={onCompare} onRemove={onRemove} />
      ))}
    </ul>
  )
}

function ResultRow({ item, onCompare, onRemove }: { item: Item } & Omit<Props, 'items'>) {
  const { file, result } = item
  const ready = item.status === 'done' && result?.url
  const change = ready ? percentChange(file.size, result.blob.size) : 0
  const resized = result && (result.width !== result.sourceWidth || result.height !== result.sourceHeight)

  return (
    <li className={`result panel status-${item.status}`}>
      <button
        type="button"
        className="thumb"
        disabled={!ready}
        onClick={() => onCompare(item.id)}
        aria-label={`Compare ${file.name} before and after`}
      >
        <img src={result?.url || item.sourceUrl} alt="" loading="lazy" />
      </button>

      <div className="result-info">
        <p className="result-name" title={file.name}>
          {ready ? outputName(file.name, result.format) : file.name}
        </p>
        <p className="result-meta">
          {item.status === 'queued' && 'Waiting…'}
          {item.status === 'working' && (
            <>
              <span className="spinner" aria-hidden="true" /> Optimising…
            </>
          )}
          {item.status === 'error' && <span className="error-text">{item.error}</span>}
          {ready && (
            <>
              {formatBytes(file.size)} → <strong>{formatBytes(result.blob.size)}</strong>
              {resized && (
                <span className="dims">
                  {' '}
                  · {result.sourceWidth}×{result.sourceHeight} → {result.width}×{result.height}
                </span>
              )}
              {!resized && result && (
                <span className="dims">
                  {' '}
                  · {result.width}×{result.height}
                </span>
              )}
            </>
          )}
        </p>
      </div>

      {ready && (
        <span
          className={change <= 0 ? 'badge saved' : 'badge grew'}
          title={change > 0 ? 'Larger than the original: try a lower quality or another format.' : undefined}
        >
          {change <= 0 ? `−${-change}%` : `+${change}%`}
        </span>
      )}

      <div className="result-actions">
        {ready && (
          <>
            <button type="button" className="button small" onClick={() => onCompare(item.id)}>
              Compare
            </button>
            <a className="button small primary" href={result.url} download={outputName(file.name, result.format)}>
              Download
            </a>
          </>
        )}
        <button type="button" className="icon-button" onClick={() => onRemove(item.id)} aria-label={`Remove ${file.name}`}>
          ×
        </button>
      </div>
    </li>
  )
}
