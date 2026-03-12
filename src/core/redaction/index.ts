import { useUIState } from '../../state/uiState'
import type { RedactionBox, RedactionStyle } from '../../state/uiState'

let nextId = 0
function genId(): string {
  return `r-${Date.now()}-${nextId++}`
}

export function addRedaction(box: Omit<RedactionBox, 'id'>) {
  const { redactions, setRedactions } = useUIState.getState()
  setRedactions([...redactions, { ...box, id: genId() }])
}

export function updateRedaction(id: string, patch: Partial<Pick<RedactionBox, 'x' | 'y' | 'width' | 'height'>>) {
  const { redactions, setRedactions } = useUIState.getState()
  setRedactions(redactions.map((r) => (r.id === id ? { ...r, ...patch } : r)))
}

export function removeRedaction(id: string) {
  const { redactions, setRedactions } = useUIState.getState()
  setRedactions(redactions.filter((r) => r.id !== id))
}

export function clearRedactions() {
  useUIState.getState().setRedactions([])
}

export function getRedactions(): RedactionBox[] {
  return useUIState.getState().redactions
}

export function renderRedactions(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  redactions: RedactionBox[],
  style: RedactionStyle,
  blurOpacity: number,
) {
  ctx.drawImage(img, 0, 0)

  for (const box of redactions) {
    if (style === 'blur') {
      ctx.save()
      ctx.beginPath()
      ctx.rect(box.x, box.y, box.width, box.height)
      ctx.clip()
      ctx.filter = 'blur(8px)'
      ctx.drawImage(img, 0, 0)
      ctx.filter = 'none'
      ctx.restore()

      ctx.fillStyle = `rgba(17, 17, 17, ${blurOpacity})`
      ctx.fillRect(box.x, box.y, box.width, box.height)
    } else {
      ctx.fillStyle = '#111111'
      ctx.fillRect(box.x, box.y, box.width, box.height)
    }
    // Thin outline so boxes are visible on dark backgrounds
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.lineWidth = 1
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1)
  }
}

export function exportRedactedImage(img: HTMLImageElement): string {
  const { redactions, redactionStyle, blurOpacity } = useUIState.getState()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  renderRedactions(ctx, img, redactions, redactionStyle, blurOpacity)
  return canvas.toDataURL('image/png')
}
