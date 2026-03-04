import { create } from 'zustand'

export type RedactionBox = {
  id: string
  x: number
  y: number
  width: number
  height: number
  source: 'auto' | 'manual'
}

export type RedactionStyle = 'blackout' | 'blur'

export type CropRect = {
  x: number
  y: number
  width: number
  height: number
}

type UIState = {
  theme: 'auto' | 'light' | 'dark'
  isScanning: boolean
  redactions: RedactionBox[]
  mode: 'auto' | 'manual' | 'crop'
  redactionStyle: RedactionStyle
  blurOpacity: number
  cropDraftRect: CropRect | undefined
  setTheme: (theme: UIState['theme']) => void
  setIsScanning: (isScanning: boolean) => void
  setRedactions: (redactions: RedactionBox[]) => void
  setMode: (mode: UIState['mode']) => void
  setRedactionStyle: (style: RedactionStyle) => void
  setBlurOpacity: (opacity: number) => void
  setCropDraftRect: (rect: CropRect) => void
  clearCropDraftRect: () => void
}

export const useUIState = create<UIState>((set) => ({
  theme: 'auto',
  isScanning: false,
  redactions: [],
  mode: 'auto',
  redactionStyle: 'blackout',
  blurOpacity: 0.6,
  cropDraftRect: undefined,
  setTheme: (theme) => set({ theme }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setRedactions: (redactions) => set({ redactions }),
  setMode: (mode) => set({ mode }),
  setRedactionStyle: (redactionStyle) => set({ redactionStyle }),
  setBlurOpacity: (blurOpacity) => set({ blurOpacity }),
  setCropDraftRect: (cropDraftRect) => set({ cropDraftRect }),
  clearCropDraftRect: () => set({ cropDraftRect: undefined }),
}))
