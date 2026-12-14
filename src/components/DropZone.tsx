import { useRef } from 'react'

type Props = {
  compact: boolean
  onFiles: (files: File[]) => void
  onSample: () => void
}

/** Browse button / drop target. Dropping and pasting are handled page-wide by App. */
export function DropZone({ compact, onFiles, onSample }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={compact ? 'dropzone compact' : 'dropzone'}>
      <button type="button" className="dropzone-target" onClick={() => inputRef.current?.click()}>
        <ImageIcon />
        <span className="dropzone-title">{compact ? 'Add more images' : 'Drop images here'}</span>
        {!compact && <span className="dropzone-hint">or click to browse, or paste with Ctrl+V</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])])
          e.target.value = '' // allow choosing the same files again
        }}
      />
      {!compact && (
        <p className="samples">
          No image handy?{' '}
          <button type="button" className="link-button" onClick={onSample}>
            Try a sample
          </button>
        </p>
      )}
    </div>
  )
}

function ImageIcon() {
  return (
    <svg
      className="dropzone-icon"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="6" width="24" height="20" rx="2" />
      <circle cx="11" cy="12.5" r="2.5" />
      <path d="M4 22l7-7 5 5 4-4 8 8" />
    </svg>
  )
}
