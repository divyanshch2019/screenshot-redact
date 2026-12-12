import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUIState } from '../../state/uiState'
import {
  addRedaction,
  clearRedactions,
  getRedactions,
  removeRedaction,
  renderRedactions,
  updateRedaction,
} from './index'

const box = { x: 10, y: 20, width: 100, height: 30, source: 'manual' as const }

beforeEach(() => {
  useUIState.setState({ redactions: [] })
})

describe('redaction store helpers', () => {
  it('adds a redaction and assigns it a unique id', () => {
    addRedaction(box)
    addRedaction(box)

    const [first, second] = getRedactions()
    expect(getRedactions()).toHaveLength(2)
    expect(first).toMatchObject(box)
    expect(first?.id).toBeTruthy()
    expect(first?.id).not.toBe(second?.id)
  })

  it('updates only the redaction with the matching id', () => {
    addRedaction(box)
    addRedaction({ ...box, x: 500 })
    const [first, second] = getRedactions()

    updateRedaction(first!.id, { x: 11, width: 150 })

    expect(getRedactions()[0]).toMatchObject({ x: 11, width: 150, y: 20, height: 30 })
    expect(getRedactions()[1]).toEqual(second)
  })

  it('leaves redactions unchanged when updating an unknown id', () => {
    addRedaction(box)
    const before = getRedactions()
    updateRedaction('missing', { x: 1 })
    expect(getRedactions()).toEqual(before)
  })

  it('removes a redaction by id', () => {
    addRedaction(box)
    addRedaction({ ...box, x: 500 })
    const [first, second] = getRedactions()

    removeRedaction(first!.id)

    expect(getRedactions()).toEqual([second])
  })

  it('clears every redaction', () => {
    addRedaction(box)
    addRedaction(box)
    clearRedactions()
    expect(getRedactions()).toEqual([])
  })
})

function createMockContext() {
  const calls: string[] = []
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    filter: 'none',
    drawImage: vi.fn(() => calls.push('drawImage')),
    fillRect: vi.fn(() => calls.push('fillRect')),
    strokeRect: vi.fn(() => calls.push('strokeRect')),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, mock: ctx, calls }
}

const image = {} as HTMLImageElement
const redactions = [{ ...box, id: 'r-1' }]

describe('renderRedactions', () => {
  it('draws only the image when there are no redactions', () => {
    const { ctx, mock } = createMockContext()
    renderRedactions(ctx, image, [], 'blackout', 0.6)
    expect(mock.drawImage).toHaveBeenCalledTimes(1)
    expect(mock.fillRect).not.toHaveBeenCalled()
  })

  it('fills a solid box in blackout style', () => {
    const { ctx, mock } = createMockContext()
    renderRedactions(ctx, image, redactions, 'blackout', 0.6)

    expect(mock.fillRect).toHaveBeenCalledWith(10, 20, 100, 30)
    expect(mock.drawImage).toHaveBeenCalledTimes(1)
    expect(mock.clip).not.toHaveBeenCalled()
  })

  it('blurs inside a clipped region and tints it with the blur opacity', () => {
    const { ctx, mock } = createMockContext()
    renderRedactions(ctx, image, redactions, 'blur', 0.4)

    expect(mock.rect).toHaveBeenCalledWith(10, 20, 100, 30)
    expect(mock.clip).toHaveBeenCalled()
    expect(mock.drawImage).toHaveBeenCalledTimes(2)
    expect(mock.fillRect).toHaveBeenCalledWith(10, 20, 100, 30)
    expect(mock.filter).toBe('none')
  })

  it('draws a thin outline inset by half a pixel', () => {
    const { ctx, mock } = createMockContext()
    renderRedactions(ctx, image, redactions, 'blackout', 0.6)
    expect(mock.strokeRect).toHaveBeenCalledWith(10.5, 20.5, 99, 29)
  })

  it('draws the base image before any redaction', () => {
    const { ctx, calls } = createMockContext()
    renderRedactions(ctx, image, redactions, 'blackout', 0.6)
    expect(calls[0]).toBe('drawImage')
  })
})
