import type { JobRequest, JobResult } from './worker'
import type { Settings } from './settings'

type Success = Extract<JobResult, { ok: true }>
type Task = {
  file: Blob
  settings: Settings
  onStart: () => void
  resolve: (result: Success) => void
  reject: (err: Error) => void
}

export class CancelledError extends Error {
  constructor() {
    super('Cancelled')
  }
}

/**
 * A few workers sharing one queue. Big images need a lot of memory while they're
 * being processed, so the pool stays small even on machines with many cores.
 */
export class WorkerPool {
  private queue: Task[] = []
  private idle: Worker[] = []
  private running = new Map<number, { worker: Worker; task: Task }>()
  private nextId = 1

  constructor(size = Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))) {
    for (let i = 0; i < size; i++) this.idle.push(this.spawn())
  }

  private spawn(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<JobResult>) => this.finish(e.data)
    // A crash (e.g. running out of memory on a huge image) never posts a reply:
    // fail that job and swap in a fresh worker so the queue keeps moving.
    worker.onerror = (e) => {
      e.preventDefault()
      for (const [id, job] of this.running) {
        if (job.worker !== worker) continue
        this.running.delete(id)
        job.task.reject(new Error('The image was too large or the encoder crashed.'))
        worker.terminate()
        this.idle.push(this.spawn())
        this.pump()
        return
      }
    }
    return worker
  }

  run(file: Blob, settings: Settings, onStart: () => void): Promise<Success> {
    return new Promise((resolve, reject) => {
      this.queue.push({ file, settings, onStart, resolve, reject })
      this.pump()
    })
  }

  /** Drop everything still waiting. Jobs already running finish, but nobody is waiting for them. */
  clear() {
    for (const task of this.queue.splice(0)) task.reject(new CancelledError())
  }

  terminate() {
    this.clear()
    for (const { worker, task } of this.running.values()) {
      task.reject(new CancelledError())
      worker.terminate()
    }
    for (const worker of this.idle) worker.terminate()
    this.running.clear()
    this.idle = []
  }

  private pump() {
    while (this.idle.length && this.queue.length) {
      const worker = this.idle.pop()!
      const task = this.queue.shift()!
      const id = this.nextId++
      this.running.set(id, { worker, task })
      task.onStart()
      worker.postMessage({ id, file: task.file, settings: task.settings } satisfies JobRequest)
    }
  }

  private finish(result: JobResult) {
    const job = this.running.get(result.id)
    if (!job) return
    this.running.delete(result.id)
    this.idle.push(job.worker)
    if (result.ok) job.task.resolve(result)
    else job.task.reject(new Error(result.error))
    this.pump()
  }
}
