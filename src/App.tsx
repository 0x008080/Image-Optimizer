import { useCallback, useEffect, useRef, useState } from 'react'
import { CompareDialog } from './components/CompareDialog'
import { DropZone } from './components/DropZone'
import { ResultList } from './components/ResultList'
import { SettingsPanel } from './components/SettingsPanel'
import { Summary } from './components/Summary'
import { CancelledError, WorkerPool } from './optimize/pool'
import { DEFAULT_SETTINGS, FORMATS, type Format, type Settings } from './optimize/settings'
import { makeSampleImage } from './sample'

const REPO_URL = 'https://github.com/0x008080/Image-Optimizer'
// TODO: replace with the portfolio's URL once it's deployed.
const PORTFOLIO_URL = '#'

export type Item = {
  id: number
  file: File
  sourceUrl: string
  status: 'queued' | 'working' | 'done' | 'error'
  /** Which run this item's current status belongs to; results from older runs are ignored. */
  job: number
  result?: {
    format: Format
    blob: Blob
    url: string
    width: number
    height: number
    sourceWidth: number
    sourceHeight: number
  }
  error?: string
}

let nextId = 1
let nextJob = 1

function App() {
  const [items, setItems] = useState<Item[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [comparing, setComparing] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const poolRef = useRef<WorkerPool | null>(null)
  const settingsRef = useRef(settings)
  const itemsRef = useRef(items)
  /** Latest job number per item, so finished jobs from superseded runs can be dropped. */
  const currentJob = useRef(new Map<number, number>())

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    const pool = new WorkerPool()
    poolRef.current = pool
    return () => pool.terminate()
  }, [])

  const update = (id: number, job: number, patch: Partial<Item>) =>
    setItems((all) => all.map((i) => (i.id === id && i.job === job ? { ...i, ...patch } : i)))

  /** Queue one item with the current settings; returns its new job number. */
  const process = useCallback((id: number, file: File) => {
    const job = nextJob++
    currentJob.current.set(id, job)
    const settings = settingsRef.current
    poolRef.current!.run(file, settings, () => update(id, job, { status: 'working' })).then(
      (r) => {
        if (currentJob.current.get(id) !== job) return // superseded or removed
        const blob = new Blob([r.buffer], { type: FORMATS[settings.format].mime })
        update(id, job, {
          status: 'done',
          result: {
            format: settings.format,
            blob,
            url: URL.createObjectURL(blob),
            width: r.width,
            height: r.height,
            sourceWidth: r.sourceWidth,
            sourceHeight: r.sourceHeight,
          },
        })
      },
      (err) => {
        if (err instanceof CancelledError || currentJob.current.get(id) !== job) return
        update(id, job, { status: 'error', error: err.message })
      },
    )
    return job
  }, [])

  const addFiles = useCallback(
    (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith('image/'))
      if (!images.length) return
      const added = images.map((file) => {
        const id = nextId++
        return { id, file, sourceUrl: URL.createObjectURL(file), status: 'queued' as const, job: process(id, file) }
      })
      setItems((all) => [...all, ...added])
    },
    [process],
  )

  // Re-run everything when the settings change (after a short pause, so dragging
  // the quality slider doesn't start a new run on every step).
  useEffect(() => {
    if (settingsRef.current === settings) return
    const timer = setTimeout(() => {
      settingsRef.current = settings
      poolRef.current!.clear()
      setItems(
        itemsRef.current.map((i) => ({ ...i, status: 'queued', result: undefined, error: undefined, job: process(i.id, i.file) })),
      )
    }, 350)
    return () => clearTimeout(timer)
  }, [settings, process])

  // Free object URLs that are no longer shown (removed items, replaced results).
  const urls = useRef(new Set<string>())
  useEffect(() => {
    const live = new Set(items.flatMap((i) => [i.sourceUrl, i.result?.url ?? '']))
    for (const url of urls.current) if (!live.has(url)) URL.revokeObjectURL(url)
    urls.current = live
  }, [items])

  const remove = (id: number) => {
    currentJob.current.delete(id)
    setItems((all) => all.filter((i) => i.id !== id))
  }
  const clearAll = () => {
    poolRef.current!.clear()
    currentJob.current.clear()
    setItems([])
  }

  // Accept files dropped anywhere on the page, and images pasted from the clipboard.
  useEffect(() => {
    let depth = 0 // dragenter/leave fire for every child element crossed
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files')
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth++
      setDragging(true)
    }
    const leave = () => {
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragging(false)
    }
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault()
    }
    const drop = (e: DragEvent) => {
      e.preventDefault()
      depth = 0
      setDragging(false)
      addFiles([...(e.dataTransfer?.files ?? [])])
    }
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])]
      if (files.length) addFiles(files.map((f, n) => (f.name === 'image.png' ? rename(f, `pasted-${n + 1}.png`) : f)))
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', paste)
    }
  }, [addFiles])

  const compareItem = items.find((i) => i.id === comparing && i.result?.url)

  return (
    <>
      <header className="site-header">
        <div className="brand">
          <span className="brand-name">Image Optimizer</span>
          <span className="brand-tag">Shrink, resize and convert images in your browser</span>
        </div>
        <nav className="header-links">
          <a className="header-link" href={PORTFOLIO_URL}>
            Beyond Bytecode
          </a>
          <a className="header-link" href={REPO_URL} target="_blank" rel="noreferrer">
            Source on GitHub
          </a>
        </nav>
      </header>

      <main className="layout">
        <SettingsPanel settings={settings} onChange={setSettings} />
        <section className="work" aria-label="Images">
          <DropZone compact={items.length > 0} onFiles={addFiles} onSample={async () => addFiles([await makeSampleImage()])} />
          {items.length > 0 && (
            <>
              <Summary items={items} onClear={clearAll} />
              <ResultList items={items} onCompare={setComparing} onRemove={remove} />
            </>
          )}
        </section>
      </main>

      <footer className="site-footer">
        Your images never leave your device: everything runs locally in the browser. Re-encoding also strips
        metadata such as camera details and GPS location.
      </footer>

      {compareItem && <CompareDialog item={compareItem} onClose={() => setComparing(null)} />}

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <span>Drop to optimise</span>
        </div>
      )}
    </>
  )
}

function rename(file: File, name: string) {
  return new File([file], name, { type: file.type, lastModified: file.lastModified })
}

export default App
