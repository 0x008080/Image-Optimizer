import { useState } from 'react'
import { FORMATS, parseLimit, type Format, type Settings } from '../optimize/settings'

const SIZE_PRESETS = [
  { label: 'Original', w: null, h: null },
  { label: '4K', w: 3840, h: 2160 },
  { label: '1080p', w: 1920, h: 1080 },
  { label: 'Web', w: 1280, h: 1280 },
  { label: 'Thumb', w: 400, h: 400 },
] as const

type Props = { settings: Settings; onChange: (settings: Settings) => void }

export function SettingsPanel({ settings, onChange }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch })
  // The size fields keep their own text so typing "19" on the way to "1920" isn't rewritten.
  const [widthText, setWidthText] = useState(settings.maxWidth?.toString() ?? '')
  const [heightText, setHeightText] = useState(settings.maxHeight?.toString() ?? '')
  const lossless = settings.format === 'png'

  return (
    <aside className="panel settings" aria-label="Settings">
      <h2 className="panel-title">Output</h2>

      <fieldset className="field">
        <legend>Format</legend>
        <div className="segmented">
          {(Object.keys(FORMATS) as Format[]).map((format) => (
            <button
              key={format}
              type="button"
              aria-pressed={settings.format === format}
              onClick={() => set({ format })}
            >
              {FORMATS[format].label}
            </button>
          ))}
        </div>
        <p className="hint">{FORMATS[settings.format].hint}</p>
      </fieldset>

      <div className="field">
        <label htmlFor="quality" className="field-label">
          Quality <output htmlFor="quality">{lossless ? 'Lossless' : settings.quality}</output>
        </label>
        <input
          id="quality"
          type="range"
          min={1}
          max={100}
          value={settings.quality}
          disabled={lossless}
          onChange={(e) => set({ quality: Number(e.target.value) })}
        />
        <p className="hint">{lossless ? 'PNG keeps every pixel exactly.' : 'Around 70–80 looks the same to most eyes.'}</p>
      </div>

      <fieldset className="field">
        <legend>Max size</legend>
        <div className="chips">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={settings.maxWidth === p.w && settings.maxHeight === p.h}
              onClick={() => {
                setWidthText(p.w?.toString() ?? '')
                setHeightText(p.h?.toString() ?? '')
                set({ maxWidth: p.w, maxHeight: p.h })
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="size-inputs">
          <label>
            <span>Width</span>
            <input
              inputMode="numeric"
              placeholder="Any"
              value={widthText}
              onChange={(e) => {
                setWidthText(e.target.value)
                set({ maxWidth: parseLimit(e.target.value) })
              }}
            />
          </label>
          <span aria-hidden="true">×</span>
          <label>
            <span>Height</span>
            <input
              inputMode="numeric"
              placeholder="Any"
              value={heightText}
              onChange={(e) => {
                setHeightText(e.target.value)
                set({ maxHeight: parseLimit(e.target.value) })
              }}
            />
          </label>
        </div>
        <p className="hint">Images are scaled down to fit, keeping their shape. Never scaled up.</p>
      </fieldset>
    </aside>
  )
}
