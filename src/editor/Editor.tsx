import { useEffect, useRef, useCallback, useState } from 'react'
import { useUIState } from '../state/uiState'
import type { RedactionBox, RedactionStyle } from '../state/uiState'
import { addRedaction, clearRedactions, updateRedaction, removeRedaction, exportRedactedImage, renderRedactions } from '../core/redaction'
import { detectSensitiveBlocks, DEFAULT_DETECTION_ENABLED } from '../core/detection'
import type { DetectionType, DetectionEnabled } from '../core/detection'
import { canExport, recordExport, getEffectiveMode } from '../core/usageLimiter'
import { domBlocksPromise } from './index'

type Props = {
  imageData: string
}

const FREE_DETECTION: Array<{ label: string; key: DetectionType }> = [
  { label: 'Emails', key: 'email' },
  { label: 'Phone Numbers', key: 'phone' },
  { label: 'Credit Cards', key: 'credit_card' },
]

const PREMIUM_DETECTION: Array<{ label: string; key: DetectionType }> = [
  { label: 'SSN', key: 'ssn' },
  { label: 'API Keys', key: 'api_key' },
  { label: 'JWT Tokens', key: 'jwt' },
]

const PREMIUM_KEYS = new Set<DetectionType>(['ssn', 'api_key', 'jwt'])

const HANDLE_SIZE = 10
const CLOSE_RADIUS = 7
type Corner = 'tl' | 'tr' | 'bl' | 'br'
type DragState =
  | { kind: 'drawing'; startX: number; startY: number }
  | { kind: 'moving'; id: string; offsetX: number; offsetY: number }
  | { kind: 'resizing'; id: string; corner: Corner; originBox: RedactionBox }

function getCanvasCoords(
  e: React.MouseEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  }
}

function hitCorner(box: RedactionBox, cx: number, cy: number): Corner | null {
  const hs = HANDLE_SIZE
  const corners: [Corner, number, number][] = [
    ['tl', box.x, box.y],
    ['tr', box.x + box.width, box.y],
    ['bl', box.x, box.y + box.height],
    ['br', box.x + box.width, box.y + box.height],
  ]
  for (const [corner, hx, hy] of corners) {
    if (Math.abs(cx - hx) <= hs && Math.abs(cy - hy) <= hs) return corner
  }
  return null
}

function hitBox(box: RedactionBox, cx: number, cy: number): boolean {
  return cx >= box.x && cx <= box.x + box.width && cy >= box.y && cy <= box.y + box.height
}

function getCloseCenter(box: RedactionBox): { cx: number; cy: number } {
  return { cx: box.x + box.width - CLOSE_RADIUS, cy: box.y + CLOSE_RADIUS }
}

function hitClose(box: RedactionBox, mx: number, my: number): boolean {
  const { cx, cy } = getCloseCenter(box)
  return (mx - cx) ** 2 + (my - cy) ** 2 <= (CLOSE_RADIUS + 4) ** 2
}

function drawCloseButton(ctx: CanvasRenderingContext2D, box: RedactionBox) {
  const { cx, cy } = getCloseCenter(box)
  const r = CLOSE_RADIUS

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 4
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.restore()

  const s = 3
  ctx.beginPath()
  ctx.moveTo(cx - s, cy - s)
  ctx.lineTo(cx + s, cy + s)
  ctx.moveTo(cx + s, cy - s)
  ctx.lineTo(cx - s, cy + s)
  ctx.strokeStyle = '#6b7280'
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawRedactionsWithSelection(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  redactions: RedactionBox[],
  selectedId: string | null,
) {
  const { redactionStyle, blurOpacity } = useUIState.getState()
  renderRedactions(ctx, img, redactions, redactionStyle, blurOpacity)

  if (selectedId) {
    const sel = redactions.find((r) => r.id === selectedId)
    if (sel) {
      ctx.strokeStyle = '#10b981'
      ctx.lineWidth = 2
      ctx.strokeRect(sel.x, sel.y, sel.width, sel.height)

      const hs = HANDLE_SIZE
      ctx.fillStyle = '#10b981'
      const corners: [number, number][] = [
        [sel.x, sel.y],
        [sel.x + sel.width, sel.y],
        [sel.x, sel.y + sel.height],
        [sel.x + sel.width, sel.y + sel.height],
      ]
      for (const [hx, hy] of corners) {
        ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs)
      }

      drawCloseButton(ctx, sel)
    }
  }
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
      <path
        fillRule="evenodd"
        d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
        clipRule="evenodd"
      />
    </svg>
  )
}

export function Editor({ imageData }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [detectionEnabled, setDetectionEnabled] = useState<DetectionEnabled>(DEFAULT_DETECTION_ENABLED)

  const mode = useUIState((s) => s.mode)
  const setMode = useUIState((s) => s.setMode)
  const redactions = useUIState((s) => s.redactions)
  const redactionStyle = useUIState((s) => s.redactionStyle)
  const setRedactionStyle = useUIState((s) => s.setRedactionStyle)
  const blurOpacity = useUIState((s) => s.blurOpacity)
  const setBlurOpacity = useUIState((s) => s.setBlurOpacity)

  // Load image
  useEffect(() => {
    if (!imageData) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.src = imageData
    img.onload = () => {
      imageRef.current = img
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      drawRedactionsWithSelection(ctx, img, useUIState.getState().redactions, selectedId)
    }
  }, [imageData, selectedId])

  // Redraw when redactions, selection, or style change
  useEffect(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawRedactionsWithSelection(ctx, img, redactions, selectedId)
  }, [redactions, selectedId, redactionStyle, blurOpacity])

  // Delete on Backspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
        e.preventDefault()
        removeRedaction(selectedId)
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  // Load persisted settings on mount
  useEffect(() => {
    chrome.storage.local
      .get(['theme', 'redactionStyle', 'blurOpacity', 'detectionEnabled'])
      .then((data) => {
        const { setTheme, setRedactionStyle, setBlurOpacity } = useUIState.getState()
        const t = data['theme'] as 'auto' | 'light' | 'dark' | undefined
        if (t === 'auto' || t === 'light' || t === 'dark') setTheme(t)
        const rs = data['redactionStyle'] as RedactionStyle | undefined
        if (rs === 'blackout' || rs === 'blur') setRedactionStyle(rs)
        const bo = data['blurOpacity']
        if (typeof bo === 'number') setBlurOpacity(bo)
        const de = data['detectionEnabled'] as Partial<DetectionEnabled> | undefined
        if (de && typeof de === 'object') {
          setDetectionEnabled({ ...DEFAULT_DETECTION_ENABLED, ...de })
        }
      })
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const { x, y } = getCanvasCoords(e, canvas)
      const currentRedactions = useUIState.getState().redactions

      // Check close button of selected box first
      if (selectedId) {
        const sel = currentRedactions.find((r) => r.id === selectedId)
        if (sel && hitClose(sel, x, y)) {
          removeRedaction(selectedId)
          setSelectedId(null)
          return
        }
      }

      // Check corners of selected box for resize
      if (selectedId) {
        const sel = currentRedactions.find((r) => r.id === selectedId)
        if (sel) {
          const corner = hitCorner(sel, x, y)
          if (corner) {
            dragRef.current = { kind: 'resizing', id: selectedId, corner, originBox: { ...sel } }
            return
          }
        }
      }

      // Check if clicking any box (iterate in reverse for top-most)
      for (let i = currentRedactions.length - 1; i >= 0; i--) {
        const box = currentRedactions[i]!
        if (hitBox(box, x, y)) {
          setSelectedId(box.id)
          dragRef.current = { kind: 'moving', id: box.id, offsetX: x - box.x, offsetY: y - box.y }
          return
        }
      }

      // No hit — deselect, start drawing if manual mode
      setSelectedId(null)
      if (mode === 'manual') {
        dragRef.current = { kind: 'drawing', startX: x, startY: y }
      }
    },
    [mode, selectedId],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current
      if (!drag) return
      const canvas = canvasRef.current
      const img = imageRef.current
      if (!canvas || !img) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const { x, y } = getCanvasCoords(e, canvas)

      if (drag.kind === 'drawing') {
        const currentRedactions = useUIState.getState().redactions
        drawRedactionsWithSelection(ctx, img, currentRedactions, selectedId)
        ctx.fillStyle = 'rgba(17, 17, 17, 0.7)'
        ctx.fillRect(drag.startX, drag.startY, x - drag.startX, y - drag.startY)
        return
      }

      if (drag.kind === 'moving') {
        updateRedaction(drag.id, {
          x: x - drag.offsetX,
          y: y - drag.offsetY,
        })
        return
      }

      if (drag.kind === 'resizing') {
        const ob = drag.originBox
        let nx = ob.x
        let ny = ob.y
        let nw = ob.width
        let nh = ob.height

        if (drag.corner === 'tl') {
          nx = x; ny = y
          nw = ob.x + ob.width - x
          nh = ob.y + ob.height - y
        } else if (drag.corner === 'tr') {
          ny = y
          nw = x - ob.x
          nh = ob.y + ob.height - y
        } else if (drag.corner === 'bl') {
          nx = x
          nw = ob.x + ob.width - x
          nh = y - ob.y
        } else {
          nw = x - ob.x
          nh = y - ob.y
        }

        // Normalize negative dimensions
        if (nw < 0) { nx += nw; nw = -nw }
        if (nh < 0) { ny += nh; nh = -nh }

        updateRedaction(drag.id, { x: nx, y: ny, width: nw, height: nh })
      }
    },
    [selectedId],
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current
      if (!drag) return
      dragRef.current = null

      if (drag.kind === 'drawing') {
        const canvas = canvasRef.current
        if (!canvas) return
        const { x, y } = getCanvasCoords(e, canvas)
        const w = Math.abs(x - drag.startX)
        const h = Math.abs(y - drag.startY)
        if (w < 3 || h < 3) return

        addRedaction({
          x: Math.min(drag.startX, x),
          y: Math.min(drag.startY, y),
          width: w,
          height: h,
          source: 'manual',
        })
      }
    },
    [],
  )

  function toggleDetection(key: DetectionType) {
    const updated = { ...detectionEnabled, [key]: !detectionEnabled[key] }
    setDetectionEnabled(updated)
    chrome.storage.local.set({ detectionEnabled: updated })
  }

  if (!imageData) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-[#0F172A]">
        <div className="text-center">
          <p className="text-base font-semibold text-gray-900 dark:text-slate-100">No image loaded</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Capture a webpage from the extension popup.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50 dark:bg-[#0F172A]">
      {/* Toolbar */}
      <header className="flex items-center justify-between bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4">
        {/* Left: Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 dark:bg-emerald-400 flex items-center justify-center text-white dark:text-slate-900">
            <ShieldIcon />
          </div>
          <span className="text-lg font-semibold text-gray-900 dark:text-slate-100">
            Redactly
          </span>
        </div>

        {/* Center: Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
              bg-emerald-500 hover:bg-emerald-600 text-white
              dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
              transition-all duration-150 hover:scale-[1.02]"
            onClick={() => {
              const canvas = canvasRef.current
              if (!canvas) return
              getEffectiveMode().then((mode) => {
                domBlocksPromise.then((blocks) => {
                  const scaleX = canvas.width / window.innerWidth
                  const scaleY = canvas.height / window.innerHeight
                  const enabledTypes = (Object.keys(detectionEnabled) as DetectionType[]).filter(
                    (key) => detectionEnabled[key] && (mode === 'premium' || !PREMIUM_KEYS.has(key)),
                  )
                  const boxes = detectSensitiveBlocks(blocks, enabledTypes)
                  for (const box of boxes) {
                    addRedaction({
                      x: box.x * scaleX,
                      y: box.y * scaleY,
                      width: box.width * scaleX,
                      height: box.height * scaleY,
                      source: 'auto',
                    })
                  }
                })
              })
            }}
          >
            Auto Redact
          </button>

          {(['manual', 'crop'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                ${mode === m
                  ? 'bg-gray-100 dark:bg-slate-700 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-slate-100'
                  : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                }`}
              onClick={() => setMode(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}

          <button
            type="button"
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 transition-colors"
            onClick={() => {
              clearRedactions()
              setSelectedId(null)
              setExportError(null)
            }}
          >
            Reset
          </button>
        </div>

        {/* Right: Download */}
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            disabled={!imageData}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150
              ${imageData
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900 hover:scale-[1.02]'
                : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            onClick={() => {
              const img = imageRef.current
              if (!img) return
              canExport().then(({ allowed }) => {
                if (!allowed) {
                  setExportError('Free limit reached. Upgrade to Pro for unlimited exports.')
                  return
                }
                setSelectedId(null)
                setExportError(null)
                const dataUrl = exportRedactedImage(img)
                const a = document.createElement('a')
                a.href = dataUrl
                a.download = 'redacted.png'
                a.click()
                recordExport()
              })
            }}
          >
            <DownloadIcon />
            Download
          </button>
          {exportError && (
            <p className="text-xs text-red-500 dark:text-red-400 max-w-[200px] text-right leading-tight">
              {exportError}
            </p>
          )}
        </div>
      </header>

      {/* Body */}
      <main className="flex flex-1 overflow-hidden">
        {/* Canvas area */}
        <div className="flex flex-1 items-center justify-center overflow-auto p-8 bg-gray-100 dark:bg-[#0F172A] grid-pattern">
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
            <canvas
              ref={canvasRef}
              className={`block max-w-full ${mode === 'manual' ? 'cursor-crosshair' : 'cursor-default'}`}
              tabIndex={0}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            />
          </div>
        </div>

        {/* Sidebar */}
        <aside className="w-80 shrink-0 border-l border-gray-200 dark:border-slate-700 p-6 overflow-y-auto bg-gray-50 dark:bg-[#0F172A]">
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-6">
              Detection Types
            </h2>

            <div className="space-y-4">
              {FREE_DETECTION.map(({ label, key }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={detectionEnabled[key]}
                    onChange={() => toggleDetection(key)}
                    className="w-4 h-4 accent-emerald-500 rounded border border-gray-300 dark:border-slate-600"
                  />
                  <span className="text-sm font-medium text-gray-900 dark:text-slate-100 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                    {label}
                  </span>
                </label>
              ))}

              <div className="border-t border-gray-200 dark:border-slate-700 pt-4 mt-2">
                <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">Premium Features</p>

                <div className="space-y-4">
                  {PREMIUM_DETECTION.map(({ label, key }) => (
                    <label key={key} className="flex items-center gap-3 opacity-60 cursor-not-allowed">
                      <input
                        type="checkbox"
                        checked={detectionEnabled[key]}
                        disabled
                        className="w-4 h-4 rounded border border-gray-300 dark:border-slate-600"
                      />
                      <span className="text-sm font-medium text-gray-600 dark:text-slate-400 flex items-center gap-2">
                        {label}
                        <LockIcon />
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  className="w-full px-4 py-2 rounded-lg text-sm font-medium
                    border border-gray-200 dark:border-slate-700
                    text-gray-600 dark:text-slate-400
                    hover:text-emerald-500 dark:hover:text-emerald-400
                    hover:border-emerald-500 dark:hover:border-emerald-400
                    transition-all duration-150"
                  onClick={() => {
                    // TODO: open premium upgrade flow — Slice 8
                  }}
                >
                  Upgrade to Pro
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-6 shadow-sm mt-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-4">
              Redaction Style
            </h2>

            <div className="flex gap-2">
              {(['blackout', 'blur'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                    ${redactionStyle === s
                      ? 'bg-emerald-500 border-emerald-500 text-white dark:bg-emerald-400 dark:border-emerald-400 dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                    }`}
                  onClick={() => setRedactionStyle(s)}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>

            {redactionStyle === 'blur' && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Blur Opacity</span>
                  <span className="text-sm text-gray-500 dark:text-slate-400">{Math.round(blurOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={blurOpacity}
                  onChange={(e) => setBlurOpacity(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  )
}
