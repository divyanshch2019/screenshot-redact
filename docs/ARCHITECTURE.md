# PixelCloak Architecture

## Overview

PixelCloak is a fully client-side Chrome Extension (Manifest v3).

All processing is local.

The system consists of:

1. UI Layer (React)
2. Core Engine Layer
3. Content Script Extraction Layer
4. Chrome Runtime Layer
5. Storage Layer

No OCR.
No WASM.
No remote scripts.

---

## Content Script Extraction Layer

A content script runs in the active tab and:

- Traverses visible DOM text nodes
- Extracts text content
- Uses getBoundingClientRect() to collect bounding boxes
- Filters invisible elements (display: none, visibility: hidden, opacity: 0)

It returns:
type DOMTextBlock = {
text: string
rect: {
x: number
y: number
width: number
height: number
}
}

These coordinates are relative to the viewport.

---

## Capture Flow

1. User clicks Capture
2. Background:
   - Injects content script
   - Collects DOM text blocks
   - Captures visible tab screenshot
   - Opens editor tab
   - Sends:
       - image data
       - extracted DOM blocks

3. Editor:
   - Renders image
   - Stores DOM blocks
   - Auto Redact uses regex on DOM text
