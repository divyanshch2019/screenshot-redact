import { useEffect, useRef, useCallback, useState } from 'react'
import { useUIState } from '../state/uiState'
import type { RedactionBox, RedactionStyle, CropRect } from '../state/uiState'
import { addRedaction, clearRedactions, updateRedaction, removeRedaction, exportRedactedImage, renderRedactions } from '../core/redaction'
import { detectSensitiveBlocks, DEFAULT_DETECTION_ENABLED } from '../core/detection'
import type { DetectionType, DetectionEnabled, DOMTextBlock } from '../core/detection'
import { canExport, recordExport } from '../core/usageLimiter'
import { activateLicense, verifyLicenseNow } from '../core/premiumGate'
import { domBlocksPromise } from './index'

type Props = {
  imageData: string
}

const FREE_DETECTION: Array<{ label: string; key: DetectionType; tooltip: string }> = [
  { label: 'Emails', key: 'email', tooltip: 'Detects email addresses (e.g. user@example.com)' },
  { label: 'Phone Numbers', key: 'phone', tooltip: 'Detects US and international phone number formats' },
  { label: 'Credit Cards', key: 'credit_card', tooltip: 'Detects 13–19 digit card numbers (Visa, Mastercard, Amex, etc.)' },
]

const PREMIUM_DETECTION: Array<{ label: string; key: DetectionType; tooltip: string }> = [
  { label: 'SSN', key: 'ssn', tooltip: 'Pro — Detects US Social Security Numbers (e.g. 123-45-6789)' },
  { label: 'API Keys', key: 'api_key', tooltip: 'Pro — Detects API key formats: sk-..., ghp_..., AKIA..., etc.' },
  { label: 'JWT Tokens', key: 'jwt', tooltip: 'Pro — Detects JSON Web Tokens (starting with eyJ...)' },
]

const HANDLE_SIZE = 10
const CROP_HANDLE_SIZE = 12
const CLOSE_RADIUS = 7
type Corner = 'tl' | 'tr' | 'bl' | 'br'
type CropHandle = 'tl' | 'tr' | 'bl' | 'br' | 'n' | 's' | 'e' | 'w'
type DragState =
  | { kind: 'drawing'; startX: number; startY: number }
  | { kind: 'moving'; id: string; offsetX: number; offsetY: number }
  | { kind: 'resizing'; id: string; corner: Corner; originBox: RedactionBox }
  | { kind: 'crop-moving'; offsetX: number; offsetY: number }
  | { kind: 'crop-resizing'; handle: CropHandle; originRect: CropRect }

// Normalise macOS symbol format (⌥⇧C) and Windows text format (Alt+Shift+C)
// into individual labelled key badges.
function ShortcutKeys({ shortcut }: { shortcut: string }) {
  const parts = shortcut
    .replace(/⌃/g, 'Ctrl+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+').replace(/⌘/g, 'Cmd+')
    .split('+').map((p) => p.trim()).filter(Boolean)
  return (
    <span className="inline-flex items-center gap-1">
      {parts.map((key, i) => (
        <kbd key={i} className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-sans font-medium bg-gray-100 dark:bg-slate-700 border border-gray-300 dark:border-slate-500 text-gray-700 dark:text-slate-200 shadow-[0_1px_0_0] shadow-gray-300 dark:shadow-slate-600">
          {key}
        </kbd>
      ))}
    </span>
  )
}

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

function hitCropHandle(rect: CropRect, mx: number, my: number): CropHandle | null {
  const hs = CROP_HANDLE_SIZE
  const handles: [CropHandle, number, number][] = [
    ['tl', rect.x, rect.y],
    ['tr', rect.x + rect.width, rect.y],
    ['bl', rect.x, rect.y + rect.height],
    ['br', rect.x + rect.width, rect.y + rect.height],
    ['n', rect.x + rect.width / 2, rect.y],
    ['s', rect.x + rect.width / 2, rect.y + rect.height],
    ['e', rect.x + rect.width, rect.y + rect.height / 2],
    ['w', rect.x, rect.y + rect.height / 2],
  ]
  for (const [handle, hx, hy] of handles) {
    if (Math.abs(mx - hx) <= hs && Math.abs(my - hy) <= hs) return handle
  }
  return null
}

function hitCropBox(rect: CropRect, mx: number, my: number): boolean {
  return mx >= rect.x && mx <= rect.x + rect.width && my >= rect.y && my <= rect.y + rect.height
}

function cropHandleCursor(handle: CropHandle): string {
  if (handle === 'tl' || handle === 'br') return 'nwse-resize'
  if (handle === 'tr' || handle === 'bl') return 'nesw-resize'
  if (handle === 'n' || handle === 's') return 'ns-resize'
  return 'ew-resize'
}

function drawCropOverlay(
  ctx: CanvasRenderingContext2D,
  rect: CropRect,
  cw: number,
  ch: number,
) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.fillRect(0, 0, cw, rect.y)
  ctx.fillRect(0, rect.y + rect.height, cw, ch - rect.y - rect.height)
  ctx.fillRect(0, rect.y, rect.x, rect.height)
  ctx.fillRect(rect.x + rect.width, rect.y, cw - rect.x - rect.width, rect.height)

  ctx.strokeStyle = '#10b981'
  ctx.lineWidth = 2
  ctx.setLineDash([])
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)

  const hs = CROP_HANDLE_SIZE
  const handles: [number, number][] = [
    [rect.x, rect.y],
    [rect.x + rect.width, rect.y],
    [rect.x, rect.y + rect.height],
    [rect.x + rect.width, rect.y + rect.height],
    [rect.x + rect.width / 2, rect.y],
    [rect.x + rect.width / 2, rect.y + rect.height],
    [rect.x + rect.width, rect.y + rect.height / 2],
    [rect.x, rect.y + rect.height / 2],
  ]
  for (const [hx, hy] of handles) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs)
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 2
    ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs)
  }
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
  cropDraftRect?: CropRect,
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

  if (cropDraftRect) {
    drawCropOverlay(ctx, cropDraftRect, ctx.canvas.width, ctx.canvas.height)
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

function GearIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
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

function CrownIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
      <path d="M2 6l3.293 4.39L10 2l4.707 8.39L18 6l-1.5 9h-13L2 6z" />
    </svg>
  )
}

const PRICING_URL = 'https://pixelcloak.app/pricing'

function openPricing() {
  chrome.tabs.create({ url: PRICING_URL })
}

function UpgradeModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-modal-title"
        className="relative w-full max-w-sm mx-4 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-6 pb-2 text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-500 dark:bg-emerald-400 mx-auto mb-3 flex items-center justify-center text-white dark:text-slate-900">
            <CrownIcon />
          </div>
          <h2 id="upgrade-modal-title" className="text-xl font-semibold text-gray-900 dark:text-slate-100">Upgrade to PixelCloak Pro</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            You've reached your daily export limit. Unlock unlimited exports and advanced redaction tools.
          </p>
        </div>
        <div className="px-6 py-4 space-y-2.5">
          {[
            'Unlimited exports',
            'Custom regex detection',
            'Advanced detection types',
            'Custom keyboard shortcuts',
          ].map((text) => (
            <div key={text} className="flex items-center gap-3 text-sm">
              <span className="font-bold text-emerald-500 dark:text-emerald-400">✓</span>
              <span className="text-gray-900 dark:text-slate-100 font-medium">{text}</span>
            </div>
          ))}
        </div>
        <div className="px-6 pb-6 space-y-2 pt-2">
          <button
            type="button"
            className="w-full py-3 rounded-xl text-sm font-semibold
              bg-emerald-500 hover:bg-emerald-600 text-white
              dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
              transition-all duration-150 hover:scale-[1.02]"
            onClick={openPricing}
          >
            Upgrade to Pro
          </button>
          <button
            type="button"
            className="w-full py-2.5 rounded-xl text-sm font-medium
              text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100
              transition-colors"
            onClick={onClose}
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}

function WelcomeModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        className="relative w-full max-w-sm mx-4 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700"
      >
        <div className="px-6 pt-6 pb-2 text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-500 dark:bg-emerald-400 mx-auto mb-3 flex items-center justify-center text-white dark:text-slate-900">
            <ShieldIcon />
          </div>
          <h2 id="welcome-modal-title" className="text-xl font-semibold text-gray-900 dark:text-slate-100">Welcome to PixelCloak</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Local screenshot redaction — no uploads, no accounts.</p>
        </div>
        <div className="px-6 py-4 space-y-2.5">
          {[
            'Draw boxes to manually redact sensitive areas',
            'Use Auto Redact to detect emails, phones & more',
            'Crop the image to trim unnecessary content',
            'Download or copy to clipboard when done',
          ].map((tip) => (
            <div key={tip} className="flex items-start gap-3 text-sm text-gray-600 dark:text-slate-400">
              <span className="text-emerald-500 dark:text-emerald-400 font-bold mt-0.5 shrink-0">•</span>
              <span>{tip}</span>
            </div>
          ))}
        </div>
        <div className="px-6 pb-6 pt-2">
          <button
            type="button"
            className="w-full py-3 rounded-xl text-sm font-semibold
              bg-emerald-500 hover:bg-emerald-600 text-white
              dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
              transition-all duration-150 hover:scale-[1.02]"
            onClick={onClose}
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  )
}

export function Editor({ imageData }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const adjustedBlocksRef = useRef<Promise<DOMTextBlock[]>>(domBlocksPromise)
  const originalScaleRef = useRef<{ x: number; y: number } | null>(null)
  const appliedCropRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [detectionEnabled, setDetectionEnabled] = useState<DetectionEnabled>(DEFAULT_DETECTION_ENABLED)
  const [isPremium, setIsPremium] = useState(false)
  const [usageInfo, setUsageInfo] = useState<{ count: number; limit: number } | null>(null)
  // workingImageData is the effective image source — updated destructively on crop apply
  const [workingImageData, setWorkingImageData] = useState(imageData)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [customPatterns, setCustomPatterns] = useState<Array<{name: string; pattern: string}>>([])
  const [enabledCustomPatterns, setEnabledCustomPatterns] = useState<Set<number>>(new Set())

  const [copySuccess, setCopySuccess] = useState(false)
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false)

  const [captureShortcut, setCaptureShortcut] = useState<string | null>(null)
  const [captureToast, setCaptureToast] = useState(false)
  const [isLicenseFormOpen, setIsLicenseFormOpen] = useState(false)
  const [isActivateFormOpen, setIsActivateFormOpen] = useState(false)
  const [activationKey, setActivationKey] = useState('')
  const [activationLoading, setActivationLoading] = useState(false)
  const [activationError, setActivationError] = useState<string | null>(null)
  const [activationSuccess, setActivationSuccess] = useState(false)
  const [licenseRevoked, setLicenseRevoked] = useState(false)
  const [editorAppVersion] = useState(() => chrome.runtime.getManifest().version)

  const mode = useUIState((s) => s.mode)
  const setMode = useUIState((s) => s.setMode)
  const redactions = useUIState((s) => s.redactions)
  const redactionStyle = useUIState((s) => s.redactionStyle)
  const setRedactionStyle = useUIState((s) => s.setRedactionStyle)
  const blurOpacity = useUIState((s) => s.blurOpacity)
  const setBlurOpacity = useUIState((s) => s.setBlurOpacity)
  const theme = useUIState((s) => s.theme)
  const setTheme = useUIState((s) => s.setTheme)
  const cropDraftRect = useUIState((s) => s.cropDraftRect)
  const setCropDraftRect = useUIState((s) => s.setCropDraftRect)
  const clearCropDraftRect = useUIState((s) => s.clearCropDraftRect)

  // Sync workingImageData when a new capture arrives
  useEffect(() => {
    setWorkingImageData(imageData)
  }, [imageData])

  // Load image whenever the working source changes
  useEffect(() => {
    if (!workingImageData) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.src = workingImageData
    img.onload = () => {
      imageRef.current = img
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const { redactions: r, cropDraftRect: cr } = useUIState.getState()
      drawRedactionsWithSelection(ctx, img, r, null, cr)
    }
  }, [workingImageData])

  // Redraw when redactions, selection, style, or crop draft changes
  useEffect(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawRedactionsWithSelection(ctx, img, redactions, selectedId, cropDraftRect)
  }, [redactions, selectedId, redactionStyle, blurOpacity, cropDraftRect])

  // Initialize cropDraftRect to full image bounds when entering crop mode
  useEffect(() => {
    if (mode !== 'crop') return
    const existing = useUIState.getState().cropDraftRect
    if (!existing) {
      const img = imageRef.current
      if (img) {
        setCropDraftRect({ x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight })
      }
    }
  }, [mode, setCropDraftRect])

  // Keyboard: Delete removes selected redaction; ESC cancels crop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
        e.preventDefault()
        removeRedaction(selectedId)
        setSelectedId(null)
      }
      if (e.key === 'Escape') {
        if (isSettingsOpen) {
          setIsSettingsOpen(false)
          return
        }
        if (mode === 'crop') {
          clearCropDraftRect()
          setMode('manual')
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId, mode, clearCropDraftRect, setMode, isSettingsOpen])

  // Show "Screenshot captured" toast on every mount (editor only opens after a capture)
  useEffect(() => {
    setCaptureToast(true)
    const t = setTimeout(() => setCaptureToast(false), 2500)
    return () => clearTimeout(t)
  }, [])

  // Load persisted settings on mount
  useEffect(() => {
    chrome.storage.local
      .get(['theme', 'redactionStyle', 'blurOpacity', 'detectionEnabled', 'isPremium', 'usageCount', 'lastUsageDate', 'dailyLimit', 'customDetectionPatterns', 'hasSeenWelcome'])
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
        const prem = data['isPremium'] === true
        setIsPremium(prem)
        if (!prem) {
          const today = new Date().toISOString().slice(0, 10)
          const count = data['lastUsageDate'] === today ? (typeof data['usageCount'] === 'number' ? data['usageCount'] : 0) : 0
          const limit = typeof data['dailyLimit'] === 'number' ? data['dailyLimit'] : 5
          setUsageInfo({ count, limit })
        }
        const cp = data['customDetectionPatterns']
        if (Array.isArray(cp)) {
          const parsed = cp as Array<{name: string; pattern: string}>
          setCustomPatterns(parsed)
          setEnabledCustomPatterns(new Set(parsed.map((_, i) => i)))
        }
        if (data['hasSeenWelcome'] !== true) {
          setIsWelcomeOpen(true)
          chrome.storage.local.set({ hasSeenWelcome: true })
        }
        chrome.commands.getAll((commands) => {
          const cmd = commands.find((c) => c.name === 'pixelcloak-shortcut')
          if (cmd?.shortcut) setCaptureShortcut(cmd.shortcut)
        })

        // If cached as premium, verify with server immediately — no throttle
        if (data['isPremium'] === true) {
          verifyLicenseNow().then((result) => {
            if (!result.isPremium) {
              setIsPremium(false)
              setLicenseRevoked(true)
              setIsSettingsOpen(true)
              // Lock premium detection types in state and storage
              const premiumTypes: (keyof DetectionEnabled)[] = ['ssn', 'api_key', 'jwt']
              setDetectionEnabled((prev) => {
                const updated = { ...prev, ...Object.fromEntries(premiumTypes.map((k) => [k, false])) } as DetectionEnabled
                chrome.storage.local.set({ detectionEnabled: updated })
                return updated
              })
              // Load usage info so the free tier counter shows correctly in the sidebar
              chrome.storage.local.get(['usageCount', 'lastUsageDate', 'dailyLimit']).then((usage) => {
                const today = new Date().toISOString().slice(0, 10)
                const count = usage['lastUsageDate'] === today ? (typeof usage['usageCount'] === 'number' ? usage['usageCount'] : 0) : 0
                const limit = typeof usage['dailyLimit'] === 'number' ? usage['dailyLimit'] : 5
                setUsageInfo({ count, limit })
              })
            }
          })
        }
      })
  }, [])

  // Sync state changes from Settings page (different browser context)
  useEffect(() => {
    function handleStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string) {
      if (area !== 'local') return
      if (changes['detectionEnabled']?.newValue) {
        setDetectionEnabled(changes['detectionEnabled'].newValue as DetectionEnabled)
      }
      if (changes['isPremium']?.newValue !== undefined) {
        setIsPremium(changes['isPremium'].newValue as boolean)
      }
      if (changes['customDetectionPatterns']?.newValue !== undefined) {
        const cp = changes['customDetectionPatterns'].newValue as Array<{name: string; pattern: string}>
        setCustomPatterns(cp)
        setEnabledCustomPatterns((prev) => {
          // Enable any newly added patterns (indices that didn't exist before)
          const next = new Set(prev)
          cp.forEach((_, i) => { if (!next.has(i)) next.add(i) })
          return next
        })
      }
    }
    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  function handleApplyCrop() {
    const img = imageRef.current
    if (!img || !cropDraftRect) return

    const offscreen = document.createElement('canvas')
    offscreen.width = Math.round(cropDraftRect.width)
    offscreen.height = Math.round(cropDraftRect.height)
    const offCtx = offscreen.getContext('2d')!
    offCtx.drawImage(
      img,
      cropDraftRect.x, cropDraftRect.y, cropDraftRect.width, cropDraftRect.height,
      0, 0, cropDraftRect.width, cropDraftRect.height,
    )
    const croppedUrl = offscreen.toDataURL('image/png')

    const cropX = cropDraftRect.x
    const cropY = cropDraftRect.y
    const cropW = cropDraftRect.width
    const cropH = cropDraftRect.height
    const { redactions: currentRedactions, setRedactions } = useUIState.getState()
    const adjusted = currentRedactions
      .map((r) => ({ ...r, x: r.x - cropX, y: r.y - cropY }))
      .map((r) => {
        const x1 = Math.max(r.x, 0)
        const y1 = Math.max(r.y, 0)
        const x2 = Math.min(r.x + r.width, cropW)
        const y2 = Math.min(r.y + r.height, cropH)
        return { ...r, x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
      })
      .filter((r) => r.width >= 3 && r.height >= 3)

    setRedactions(adjusted)
    setSelectedId(null)
    clearCropDraftRect()
    setMode('manual')

    // Capture original canvas scale (viewport→canvas px) at first crop, before canvas shrinks
    if (originalScaleRef.current === null) {
      const canvas = canvasRef.current!
      originalScaleRef.current = {
        x: canvas.width / window.innerWidth,
        y: canvas.height / window.innerHeight,
      }
    }
    // Accumulate crop bounds in original canvas pixels across multiple crops
    const prev = appliedCropRef.current
    appliedCropRef.current =
      prev === null
        ? { x: cropX, y: cropY, width: cropW, height: cropH }
        : { x: prev.x + cropX, y: prev.y + cropY, width: cropW, height: cropH }
    // Reset to original blocks — filter/clip happens at detection time
    adjustedBlocksRef.current = domBlocksPromise

    setWorkingImageData(croppedUrl)
  }

  function handleCancelCrop() {
    clearCropDraftRect()
    setMode('manual')
  }

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return
      const canvas = canvasRef.current
      if (!canvas) return
      const { x, y } = getCanvasCoords(e, canvas)
      const currentRedactions = useUIState.getState().redactions

      // Crop mode: only interact with the crop frame
      if (mode === 'crop') {
        if (cropDraftRect) {
          const handle = hitCropHandle(cropDraftRect, x, y)
          if (handle) {
            dragRef.current = { kind: 'crop-resizing', handle, originRect: { ...cropDraftRect } }
            return
          }
          if (hitCropBox(cropDraftRect, x, y)) {
            dragRef.current = { kind: 'crop-moving', offsetX: x - cropDraftRect.x, offsetY: y - cropDraftRect.y }
            return
          }
        }
        // Click outside frame — do nothing
        return
      }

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
    [mode, selectedId, cropDraftRect],
  )

  const handleMouseLeave = useCallback(() => {
    const canvas = canvasRef.current
    if (canvas) canvas.style.cursor = 'default'
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const { x, y } = getCanvasCoords(e, canvas)
      const drag = dragRef.current

      // No drag — update cursor based on hover position
      if (!drag) {
        if (mode === 'manual') {
          const currentRedactions = useUIState.getState().redactions
          if (selectedId) {
            const sel = currentRedactions.find((r) => r.id === selectedId)
            if (sel) {
              const corner = hitCorner(sel, x, y)
              if (corner) {
                canvas.style.cursor = corner === 'tl' || corner === 'br' ? 'nwse-resize' : 'nesw-resize'
                return
              }
            }
          }
          for (let i = currentRedactions.length - 1; i >= 0; i--) {
            if (hitBox(currentRedactions[i]!, x, y)) {
              canvas.style.cursor = 'move'
              return
            }
          }
          canvas.style.cursor = 'crosshair'
        } else if (mode === 'crop') {
          if (cropDraftRect) {
            const handle = hitCropHandle(cropDraftRect, x, y)
            if (handle) {
              canvas.style.cursor = cropHandleCursor(handle)
              return
            }
            if (hitCropBox(cropDraftRect, x, y)) {
              canvas.style.cursor = 'move'
              return
            }
          }
          canvas.style.cursor = 'default'
        } else {
          canvas.style.cursor = 'default'
        }
        return
      }

      const img = imageRef.current
      if (!img) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      if (drag.kind === 'crop-moving') {
        const cr = useUIState.getState().cropDraftRect
        if (!cr) return
        setCropDraftRect({ x: x - drag.offsetX, y: y - drag.offsetY, width: cr.width, height: cr.height })
        return
      }

      if (drag.kind === 'crop-resizing') {
        const ob = drag.originRect
        let nx = ob.x, ny = ob.y, nw = ob.width, nh = ob.height
        if (drag.handle === 'tl') {
          nx = x; ny = y; nw = ob.x + ob.width - x; nh = ob.y + ob.height - y
        } else if (drag.handle === 'tr') {
          ny = y; nw = x - ob.x; nh = ob.y + ob.height - y
        } else if (drag.handle === 'bl') {
          nx = x; nw = ob.x + ob.width - x; nh = y - ob.y
        } else if (drag.handle === 'br') {
          nw = x - ob.x; nh = y - ob.y
        } else if (drag.handle === 'n') {
          ny = y; nh = ob.y + ob.height - y
        } else if (drag.handle === 's') {
          nh = y - ob.y
        } else if (drag.handle === 'e') {
          nw = x - ob.x
        } else {
          nx = x; nw = ob.x + ob.width - x
        }
        if (nw < 0) { nx += nw; nw = -nw }
        if (nh < 0) { ny += nh; nh = -nh }
        setCropDraftRect({ x: nx, y: ny, width: nw, height: nh })
        return
      }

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

        if (nw < 0) { nx += nw; nw = -nw }
        if (nh < 0) { ny += nh; nh = -nh }

        updateRedaction(drag.id, { x: nx, y: ny, width: nw, height: nh })
      }
    },
    [selectedId, setCropDraftRect, mode, cropDraftRect],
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

  function handleModalTheme(val: 'auto' | 'light' | 'dark') {
    setTheme(val)
    chrome.storage.local.set({ theme: val })
  }

  function handleModalStyle(val: RedactionStyle) {
    setRedactionStyle(val)
    chrome.storage.local.set({ redactionStyle: val })
  }

  function handleModalBlurOpacity(val: number) {
    setBlurOpacity(val)
    chrome.storage.local.set({ blurOpacity: val })
  }



  const ACTIVATION_ERROR_MESSAGES: Record<string, string> = {
    INVALID_LICENSE: 'License key not found. Please check and try again.',
    LICENSE_EXPIRED: 'This license has expired.',
    MAX_DEVICES_REACHED: 'Device limit reached. Please deactivate another device first.',
    ALREADY_ACTIVATED: 'License already active on this device.',
  }

  async function handleActivateLicense() {
    const key = activationKey.trim()
    if (!key) return
    setActivationLoading(true)
    setActivationError(null)
    const result = await activateLicense(key)
    setActivationLoading(false)
    if (result.ok) {
      setActivationSuccess(true)
      setActivationKey('')
      setIsLicenseFormOpen(false)
      setIsActivateFormOpen(false)
      setLicenseRevoked(false)
      setIsPremium(true)
      setUsageInfo(null)
      // Enable all premium detection types immediately without requiring restart
      const premiumTypes: (keyof DetectionEnabled)[] = ['ssn', 'api_key', 'jwt']
      setDetectionEnabled((prev) => {
        const updated = { ...prev, ...Object.fromEntries(premiumTypes.map((k) => [k, true])) } as DetectionEnabled
        chrome.storage.local.set({ detectionEnabled: updated })
        return updated
      })
    } else {
      setActivationError(ACTIVATION_ERROR_MESSAGES[result.error] ?? 'Activation failed. Please try again.')
    }
  }

  if (!workingImageData) {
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
    <div className="flex h-screen flex-col bg-gray-50 dark:bg-[#0F172A] font-sans tracking-[0.2px]">
      {/* Toolbar */}
      <header className="flex items-center justify-between bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4">
        {/* Left: Logo + plan badge */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 dark:bg-emerald-400 flex items-center justify-center text-white dark:text-slate-900">
            <ShieldIcon />
          </div>
          <span className="text-lg font-semibold text-gray-900 dark:text-slate-100">PixelCloak</span>
          <span
            title={isPremium ? 'Pro plan — unlimited exports and advanced detection' : 'Free plan — 3 exports/day. Activate a license to unlock Pro.'}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border cursor-default select-none
              ${isPremium
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400 border-gray-200 dark:border-slate-600'
              }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isPremium ? 'bg-emerald-500' : 'bg-gray-400 dark:bg-slate-500'}`} />
            {isPremium ? 'Pro' : 'Free'}
          </span>
        </div>

        {/* Center: Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={mode === 'crop' || (!(Object.values(detectionEnabled) as boolean[]).some(Boolean) && enabledCustomPatterns.size === 0)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
              bg-emerald-500 text-white dark:bg-emerald-400 dark:text-slate-900
              transition-all duration-150
              ${(mode === 'crop' || (!(Object.values(detectionEnabled) as boolean[]).some(Boolean) && enabledCustomPatterns.size === 0))
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:bg-emerald-600 dark:hover:bg-emerald-300 hover:scale-[1.02]'
              }`}
            onClick={() => {
              const canvas = canvasRef.current
              if (!canvas) return
              domBlocksPromise.then((blocks) => {
                // Determine scale from viewport CSS px → original canvas px
                const origScale = originalScaleRef.current ?? {
                  x: canvas.width / window.innerWidth,
                  y: canvas.height / window.innerHeight,
                }
                const cropBounds = appliedCropRef.current

                // Convert all blocks to original canvas px
                let detectionBlocks: DOMTextBlock[] = blocks.map((b) => ({
                  text: b.text,
                  rect: {
                    x: b.rect.x * origScale.x,
                    y: b.rect.y * origScale.y,
                    width: b.rect.width * origScale.x,
                    height: b.rect.height * origScale.y,
                  },
                }))

                // Filter and clip to crop region (in original canvas px), then shift to crop-relative
                if (cropBounds !== null) {
                  const result: DOMTextBlock[] = []
                  const cLeft = cropBounds.x
                  const cTop = cropBounds.y
                  const cRight = cropBounds.x + cropBounds.width
                  const cBottom = cropBounds.y + cropBounds.height
                  for (const block of detectionBlocks) {
                    const bLeft = block.rect.x
                    const bTop = block.rect.y
                    const bRight = block.rect.x + block.rect.width
                    const bBottom = block.rect.y + block.rect.height
                    if (bRight <= cLeft || bBottom <= cTop || bLeft >= cRight || bTop >= cBottom) continue
                    const clLeft = Math.max(bLeft, cLeft)
                    const clTop = Math.max(bTop, cTop)
                    const clRight = Math.min(bRight, cRight)
                    const clBottom = Math.min(bBottom, cBottom)
                    const w = clRight - clLeft
                    const h = clBottom - clTop
                    if (w <= 0 || h <= 0) continue
                    result.push({ ...block, rect: { x: clLeft - cLeft, y: clTop - cTop, width: w, height: h } })
                  }
                  detectionBlocks = result
                }

                console.log('[PixelCloak] Auto-detect: total DOM blocks =', detectionBlocks.length)
                console.log('[PixelCloak] origScale:', origScale, '| canvas:', canvas.width, '×', canvas.height, '| editor window:', window.innerWidth, '×', window.innerHeight)
                console.log('[PixelCloak] Block texts:', detectionBlocks.map((b) => b.text))

                const enabledTypes = (Object.keys(detectionEnabled) as DetectionType[]).filter(
                  (key) => detectionEnabled[key],
                )
                const boxes = detectSensitiveBlocks(detectionBlocks, enabledTypes)
                console.log('[PixelCloak] Built-in detections found:', boxes.length)
                for (const box of boxes) {
                  // Coordinates are already in canvas px — no further scaling needed
                  addRedaction({ x: box.x, y: box.y, width: box.width, height: box.height, source: 'auto' })
                }
                // Run enabled custom patterns
                console.log('[PixelCloak] Custom patterns in state:', customPatterns.length, '| enabled indices:', [...enabledCustomPatterns])
                for (let i = 0; i < customPatterns.length; i++) {
                  if (!enabledCustomPatterns.has(i)) continue
                  const cp = customPatterns[i]
                  if (!cp) continue
                  let re: RegExp
                  try {
                    re = new RegExp(cp.pattern, 'i')
                  } catch (err) {
                    console.warn('[PixelCloak] Custom pattern invalid regex:', cp.pattern, err)
                    continue
                  }
                  console.log(`[PixelCloak] Testing pattern "${cp.name}" (${cp.pattern}) against ${detectionBlocks.length} blocks`)
                  let matchCount = 0
                  for (const block of detectionBlocks) {
                    if (re.test(block.text)) {
                      matchCount++
                      console.log(`[PixelCloak]   ✓ Match: "${block.text}" → rect:`, block.rect)
                      addRedaction({ x: block.rect.x, y: block.rect.y, width: block.rect.width, height: block.rect.height, source: 'auto' })
                    }
                  }
                  if (matchCount === 0) console.log(`[PixelCloak]   ✗ No matches for "${cp.name}"`)
                }
              })
            }}
          >
            Auto Redact
          </button>

          {(['manual', 'crop'] as const).map((m) => {
            const locked = mode === 'crop' && m === 'manual'
            return (
              <button
                key={m}
                type="button"
                disabled={locked}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                  ${mode === m
                    ? 'bg-gray-100 dark:bg-slate-700 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                  }
                  ${locked ? 'opacity-40 cursor-not-allowed' : ''}`}
                onClick={() => setMode(m)}
              >
                {m === 'manual' ? 'Manual Redact' : 'Crop'}
              </button>
            )
          })}

          <button
            type="button"
            disabled={mode === 'crop'}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150
              bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300
              ${mode === 'crop'
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:bg-gray-200 dark:hover:bg-slate-600 hover:scale-[1.02]'
              }`}
            onClick={() => {
              clearRedactions()
              clearCropDraftRect()
              setSelectedId(null)
              setExportError(null)
            }}
          >
            Reset
          </button>

        </div>

        {/* Right: Crop controls or Download + Settings */}
        <div className="flex items-center gap-3">
        <div className="flex flex-col items-end gap-1">
          {mode === 'crop' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-4 py-2 rounded-lg text-sm font-medium
                  bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700
                  text-gray-600 dark:text-slate-400
                  hover:text-gray-900 dark:hover:text-slate-100
                  transition-all duration-150"
                onClick={handleCancelCrop}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!cropDraftRect}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150
                  ${cropDraftRect
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900 hover:scale-[1.02]'
                    : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                onClick={handleApplyCrop}
              >
                Apply Crop
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!workingImageData}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150
                    ${workingImageData
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900 hover:scale-[1.02]'
                      : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                    }`}
                  onClick={() => {
                    const img = imageRef.current
                    if (!img) return
                    canExport().then(({ allowed }) => {
                      if (!allowed) {
                        setIsUpgradeModalOpen(true)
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
                <button
                  type="button"
                  disabled={!workingImageData}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                    ${workingImageData
                      ? 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 hover:scale-[1.02]'
                      : 'border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                    }`}
                  onClick={async () => {
                    const img = imageRef.current
                    if (!img) return
                    try {
                      const dataUrl = exportRedactedImage(img)
                      const res = await fetch(dataUrl)
                      const blob = await res.blob()
                      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
                      setCopySuccess(true)
                      setTimeout(() => setCopySuccess(false), 2000)
                    } catch {
                      setExportError('Failed to copy to clipboard.')
                    }
                  }}
                >
                  Copy
                </button>
              </div>
              {exportError && (
                <p className="text-xs text-red-500 dark:text-red-400 max-w-[200px] text-right leading-tight">
                  {exportError}
                </p>
              )}
            </>
          )}
        </div>
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-700 transition-all duration-150"
            onClick={() => setIsSettingsOpen(true)}
          >
            <GearIcon />
            Settings
          </button>
        </div>
      </header>


      {/* Body */}
      <main className="flex flex-1 overflow-hidden">
        {/* Canvas area */}
        <div className="flex flex-1 items-center justify-center overflow-auto p-8 bg-gray-100 dark:bg-[#0F172A] grid-pattern">
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
            <canvas
              ref={canvasRef}
              className="block max-w-full"
              tabIndex={0}
              role="img"
              aria-label="Image redaction canvas — click and drag to draw redaction boxes, right-click a box to remove it"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              onContextMenu={(e) => e.preventDefault()}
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
              {FREE_DETECTION.map(({ label, key, tooltip }) => (
                <label key={key} title={tooltip} className="flex items-center gap-3 cursor-pointer group">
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
                  {PREMIUM_DETECTION.map(({ label, key, tooltip }) => (
                    isPremium ? (
                      <label key={key} title={tooltip} className="flex items-center gap-3 cursor-pointer group">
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
                    ) : (
                      <div
                        key={key}
                        className="flex items-center gap-3 opacity-60 cursor-pointer group/lock"
                        title={`${tooltip} — click to unlock`}
                        onClick={() => setIsSettingsOpen(true)}
                        role="button"
                        aria-label={`${label} — Pro feature, click to open settings`}
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsSettingsOpen(true) }}
                      >
                        <input
                          type="checkbox"
                          checked={detectionEnabled[key]}
                          readOnly
                          aria-disabled="true"
                          tabIndex={-1}
                          className="w-4 h-4 rounded border border-gray-300 dark:border-slate-600 pointer-events-none"
                        />
                        <span className="text-sm font-medium text-gray-600 dark:text-slate-400 flex items-center gap-2 group-hover/lock:text-gray-900 dark:group-hover/lock:text-slate-100 transition-colors">
                          {label}
                          <LockIcon />
                        </span>
                      </div>
                    )
                  ))}
                </div>
              </div>

              {/* Custom Patterns */}
              <div className="border-t border-gray-200 dark:border-slate-700 pt-4 mt-2">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">Custom Patterns</p>
                  {!isPremium && <span className="text-xs text-gray-400 dark:text-slate-500 flex items-center gap-1"><LockIcon />Pro</span>}
                </div>
                {isPremium ? (
                  customPatterns.length > 0 ? (
                    <div className="space-y-3">
                      {customPatterns.map((cp, i) => (
                        <label key={i} title={cp.pattern} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={enabledCustomPatterns.has(i)}
                            onChange={() => {
                              setEnabledCustomPatterns((prev) => {
                                const next = new Set(prev)
                                if (next.has(i)) next.delete(i); else next.add(i)
                                return next
                              })
                            }}
                            className="w-4 h-4 accent-violet-500 rounded border border-gray-300 dark:border-slate-600 shrink-0"
                          />
                          <span className="text-sm font-medium text-gray-900 dark:text-slate-100 flex items-center gap-2 min-w-0 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            <span className="truncate">{cp.name}</span>
                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 font-semibold leading-none">custom</span>
                          </span>
                        </label>
                      ))}
                      <button
                        type="button"
                        onClick={() => chrome.runtime.openOptionsPage()}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 transition-colors"
                      >
                        Manage patterns in Settings →
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-slate-400 mb-2">Want to add custom patterns?</p>
                      <button
                        type="button"
                        onClick={() => chrome.runtime.openOptionsPage()}
                        className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 transition-colors"
                      >
                        Add custom patterns in Settings →
                      </button>
                    </div>
                  )
                ) : (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mb-1">Want to add custom patterns?</p>
                    <button
                      type="button"
                      onClick={() => chrome.runtime.openOptionsPage()}
                      className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 transition-colors"
                    >
                      Upgrade to Pro in Settings →
                    </button>
                  </div>
                )}
              </div>

              {/* Plan + Shortcut */}
              <div className="border-t border-gray-200 dark:border-slate-700 pt-4 mt-2">
                {isPremium ? (
                  <>
                    <p className="text-sm font-medium text-gray-900 dark:text-slate-100 whitespace-nowrap">
                      {'Plan: '}<span className="font-semibold text-emerald-500 dark:text-emerald-400">Pro</span>{' (Unlimited downloads)'}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-slate-500 mt-1.5 flex items-center gap-1.5">
                      Capture shortcut: <ShortcutKeys shortcut={captureShortcut ?? 'Alt+Shift+S'} />
                    </p>
                  </>
                ) : (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mb-3">
                      {usageInfo !== null && (
                        usageInfo.count >= usageInfo.limit
                          ? 'Daily limit reached'
                          : `${usageInfo.limit - usageInfo.count} of ${usageInfo.limit} free captures left today`
                      )}
                    </p>
                    <button
                      type="button"
                      className="w-full px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors mb-2"
                      onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
                    >
                      Upgrade to Pro →
                    </button>
                    <p className="text-xs text-center text-gray-400 dark:text-slate-500">
                      Have a key?{' '}
                      <button
                        type="button"
                        className="text-emerald-500 dark:text-emerald-400 underline underline-offset-2"
                        onClick={() => { setIsSettingsOpen(true) }}
                      >
                        Activate in Settings
                      </button>
                    </p>
                    <p className="text-xs text-gray-400 dark:text-slate-500 mt-2 flex items-center gap-1.5">
                      Capture shortcut: <ShortcutKeys shortcut={captureShortcut ?? 'Alt+Shift+S'} />
                    </p>
                  </div>
                )}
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
                  aria-label="Blur opacity"
                  aria-valuetext={`${Math.round(blurOpacity * 100)}%`}
                  title="Adjust how opaque the blur redaction appears — higher values are more obscuring"
                  value={blurOpacity}
                  onChange={(e) => setBlurOpacity(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Toasts */}
      {captureToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-lg pointer-events-none">
          Screenshot captured
        </div>
      )}
      {copySuccess && !captureToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-lg pointer-events-none">
          Image copied to clipboard
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-slate-700 shrink-0">
              <h2 id="settings-modal-title" className="text-lg font-semibold text-gray-900 dark:text-slate-100">Settings</h2>
              <button
                type="button"
                className="p-1.5 rounded-lg text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-700 transition-all duration-150"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Close settings"
              >
                <XIcon />
              </button>
            </div>

            {/* Modal body */}
            <div className="overflow-y-auto px-6 py-5 space-y-6">

              {/* Theme */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-3">Theme</h3>
                <div className="flex gap-2">
                  {(['auto', 'light', 'dark'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                        ${theme === t
                          ? 'bg-emerald-500 border-emerald-500 text-white dark:bg-emerald-400 dark:border-emerald-400 dark:text-slate-900'
                          : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                        }`}
                      onClick={() => handleModalTheme(t)}
                    >
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Redaction Style */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-3">Redaction Style</h3>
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
                      onClick={() => handleModalStyle(s)}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
                {redactionStyle === 'blur' && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-700 dark:text-slate-300">Blur Opacity</span>
                      <span className="text-sm text-gray-500 dark:text-slate-400">{Math.round(blurOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      title="Adjust how opaque the blur redaction appears — higher values are more obscuring"
                      value={blurOpacity}
                      onChange={(e) => handleModalBlurOpacity(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                )}
              </div>

              {/* Detection Types */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-3">Detection Types</h3>
                <div className="space-y-3">
                  {FREE_DETECTION.map(({ label, key, tooltip }) => (
                    <label key={key} title={tooltip} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={detectionEnabled[key]}
                        onChange={() => toggleDetection(key)}
                        className="w-4 h-4 accent-emerald-500"
                      />
                      <span className="text-sm text-gray-900 dark:text-slate-100">{label}</span>
                    </label>
                  ))}
                  {PREMIUM_DETECTION.map(({ label, key, tooltip }) => (
                    isPremium ? (
                      <label key={key} title={tooltip} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={detectionEnabled[key]}
                          onChange={() => toggleDetection(key)}
                          className="w-4 h-4 accent-emerald-500"
                        />
                        <span className="text-sm text-gray-900 dark:text-slate-100">{label}</span>
                      </label>
                    ) : (
                      <div
                        key={key}
                        className="flex items-center gap-3 opacity-60 cursor-pointer group/lock"
                        title={`${tooltip} — upgrade to Pro to unlock`}
                        onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
                      >
                        <input
                          type="checkbox"
                          checked={detectionEnabled[key]}
                          readOnly
                          className="w-4 h-4 pointer-events-none"
                        />
                        <span className="text-sm text-gray-600 dark:text-slate-400 flex items-center gap-2 group-hover/lock:text-gray-900 dark:group-hover/lock:text-slate-100 transition-colors">
                          {label}
                          <LockIcon />
                        </span>
                      </div>
                    )
                  ))}
                </div>
              </div>

              {/* Capture Shortcut */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-3">Capture Shortcut</h3>
                <div className="flex items-center justify-between">
                  <ShortcutKeys shortcut={captureShortcut ?? 'Alt+Shift+S'} />
                  <button
                    type="button"
                    className="text-xs text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 transition-colors"
                    onClick={() => { setIsSettingsOpen(false); chrome.runtime.openOptionsPage() }}
                  >
                    Change in Settings
                  </button>
                </div>
              </div>

              {/* Custom Detection */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">Custom Detection</h3>
                  {!isPremium && <span className="text-xs text-gray-400 dark:text-slate-500">Pro only</span>}
                </div>
                {isPremium ? (
                  <div className="space-y-3">
                    {customPatterns.length > 0 ? (
                      <ul className="space-y-1">
                        {customPatterns.map((cp, i) => (
                          <li key={i} title={cp.pattern} className="flex items-center gap-3 px-2.5 py-2 rounded-lg bg-gray-50 dark:bg-slate-700/60">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 font-semibold leading-none shrink-0">custom</span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{cp.name}</p>
                              <p className="text-xs text-gray-400 dark:text-slate-500 font-mono truncate">{cp.pattern}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-slate-400">No custom patterns saved yet.</p>
                    )}
                    <button
                      type="button"
                      className="w-full px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-400 transition-colors"
                      onClick={() => { setIsSettingsOpen(false); chrome.runtime.openOptionsPage() }}
                    >
                      Add or edit patterns in Settings →
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Custom regex patterns require a Pro license.{' '}
                    <button
                      type="button"
                      className="text-emerald-500 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-200 underline underline-offset-2 transition-colors"
                      onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
                    >
                      Upgrade to Pro →
                    </button>
                  </p>
                )}
              </div>

              {/* License */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-3">License</h3>
                {licenseRevoked && (
                  <p className="text-sm text-amber-600 dark:text-amber-400 mb-3">Your Pro license has left the chat 👋 — pop in a new key below to bring it back.</p>
                )}
                {activationSuccess && (
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 mb-3">License activated successfully!</p>
                )}

                {isPremium ? (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-emerald-500 dark:text-emerald-400">Pro</span>
                      <button
                        type="button"
                        className="text-sm text-emerald-500 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-200 underline underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                        onClick={() => { setIsLicenseFormOpen((v) => !v); setActivationError(null); setActivationSuccess(false) }}
                      >
                        Update license key
                      </button>
                    </div>
                    {isLicenseFormOpen && (
                      <div className="space-y-2 mt-2">
                        <input
                          type="text"
                          placeholder="RDX-XXXX-XXXX-XXXX"
                          aria-label="License key"
                          title="Your PixelCloak Pro license key — found in your purchase confirmation email"
                          value={activationKey}
                          onChange={(e) => { setActivationKey(e.target.value); setActivationError(null) }}
                          className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                        />
                        {activationError && (
                          <p className="text-xs text-red-500 dark:text-red-400">{activationError}</p>
                        )}
                        <button
                          type="button"
                          disabled={activationLoading || !activationKey.trim()}
                          className="w-full px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={handleActivateLicense}
                        >
                          {activationLoading ? 'Activating…' : 'Update Key'}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    {/* Upgrade CTA — primary */}
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-0.5">Upgrade to Pro</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mb-2">Unlimited exports · SSN & API key detection · Custom patterns</p>
                      <button
                        type="button"
                        onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
                        className="w-full px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                      >
                        Get Pro →
                      </button>
                    </div>
                    {/* Activation form — secondary, hidden until user clicks */}
                    <div className="pt-2 border-t border-gray-100 dark:border-slate-700">
                      {!isActivateFormOpen ? (
                        <button
                          type="button"
                          onClick={() => { setIsActivateFormOpen(true); setActivationError(null) }}
                          className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                        >
                          Already purchased? Enter license key →
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs text-gray-600 dark:text-slate-400">Enter your license key:</p>
                          <input
                            type="text"
                            placeholder="RDX-XXXX-XXXX-XXXX"
                            aria-label="License key"
                            title="Your PixelCloak Pro license key — found in your purchase confirmation email"
                            autoFocus
                            value={activationKey}
                            onChange={(e) => { setActivationKey(e.target.value); setActivationError(null) }}
                            className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                          />
                          {activationError && (
                            <p className="text-xs text-red-500 dark:text-red-400">{activationError}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={activationLoading || !activationKey.trim()}
                              className="flex-1 px-4 py-2 rounded-lg text-sm font-medium border border-emerald-500 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors disabled:opacity-50"
                              onClick={handleActivateLicense}
                            >
                              {activationLoading ? 'Activating…' : 'Activate License'}
                            </button>
                            <button
                              type="button"
                              onClick={() => { setIsActivateFormOpen(false); setActivationKey(''); setActivationError(null) }}
                              className="px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* About */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400 dark:text-slate-500">Version</span>
                  <span className="text-xs font-mono text-gray-500 dark:text-slate-400">v{editorAppVersion}</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {isUpgradeModalOpen && <UpgradeModal onClose={() => setIsUpgradeModalOpen(false)} />}
      {isWelcomeOpen && <WelcomeModal onClose={() => setIsWelcomeOpen(false)} />}
    </div>
  )
}
