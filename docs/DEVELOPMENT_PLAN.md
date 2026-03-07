
# PixelCloak Development Plan

Development follows vertical slices.

---

## Slice 1 — Scaffold

- Setup Vite + React + TypeScript
- Configure Manifest v3
- Setup Tailwind
- Setup Zustand
- Create folder structure

---

## Slice 2 — Popup UI

- Build popup layout
- Implement captureVisibleTab
- Connect to service worker

---

## Slice 3 — Editor Layout

- Build toolbar
- Build canvas
- Build detection panel
- Wire navigation

---

## Slice 4 — Manual Redaction

- Draw rectangle
- Resize handles
- Remove redactions

---

## Slice 5 — Detection Engine (Regex Only)

- Email
- Phone
- Credit Card

Test detection without OCR first.

---

## Slice 6 — DOM Extraction

- Inject content script into active tab
- Extract visible text nodes
- Collect bounding rectangles
- Return DOMTextBlock[]
 ---
## Slice 7 — Detection Engine

- Implement regex patterns
- Match against DOMTextBlock.text
- Return matching bounding boxes
---

## Slice 8 — Usage Limiter

- Implement daily reset logic
- Block after 3 uses (free users)

---

## Slice 9 — Premium Gate

- Lock premium detections
- Unlock via isPremium flag

---

## Slice 10— Export Engine

- Flatten canvas
- Download PNG

---

Never build all at once.
Always ship slice by slice.
Keep code simple.