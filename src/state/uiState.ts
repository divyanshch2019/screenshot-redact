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

type UIState = {
  theme: 'auto' | 'light' | 'dark'
  isScanning: boolean
  redactions: RedactionBox[]
  mode: 'auto' | 'manual' | 'crop'
  redactionStyle: RedactionStyle
  blurOpacity: number
  setTheme: (theme: UIState['theme']) => void
  setIsScanning: (isScanning: boolean) => void
  setRedactions: (redactions: RedactionBox[]) => void
  setMode: (mode: UIState['mode']) => void
  setRedactionStyle: (style: RedactionStyle) => void
  setBlurOpacity: (opacity: number) => void
}

export const useUIState = create<UIState>((set) => ({
  theme: 'auto',
  isScanning: false,
  redactions: [],
  mode: 'auto',
  redactionStyle: 'blackout',
  blurOpacity: 0.6,
  setTheme: (theme) => set({ theme }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setRedactions: (redactions) => set({ redactions }),
  setMode: (mode) => set({ mode }),
  setRedactionStyle: (redactionStyle) => set({ redactionStyle }),
  setBlurOpacity: (blurOpacity) => set({ blurOpacity }),
}))
