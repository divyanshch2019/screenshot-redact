# PixelCloak — Store Listing & Marketing Assets Guide

## Overview

Assets needed before submitting to Chrome Web Store and Edge Add-ons:

| Asset | Required | Status |
|---|---|---|
| Icon 128×128 PNG | Yes | Done (`public/icons/icon-128.png`) |
| Screenshots ×5 (1280×800) | Yes | Done (`apps/web/public/test/`) |
| Promo tile small (440×280) | Optional but recommended | Done (`docs/marketing/assets/promo-tile-440x280.png`) |
| Promo tile large (920×680) | Optional | Done (`docs/marketing/assets/promo-tile-920x680.png`) |
| Promo video (YouTube URL) | Optional | Done (https://youtu.be/KmAf19_VqFs) |
| GIF for website hero | No (but high value) | Done (`apps/web/public/demo.gif`) |

---

## Step 1 — Set up a realistic demo environment

Prepare a fake but believable page before recording anything.

**Recommended: Create a local HTML file with fake sensitive data**

Create `demo-page.html` anywhere on your machine:

```html
<!DOCTYPE html>
<html>
<body style="font-family: monospace; padding: 2rem; background: #0d1117; color: #c9d1d9;">
  <h2>Project Config — Internal</h2>
  <pre>
STRIPE_SECRET_KEY=sk_live_EXAMPLEEXAMPLEEXAMPLEEXAMPLE
DATABASE_URL=postgres://admin:p4ssw0rd@db.prod.example.com/app
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
  </pre>
  <h2>User Records</h2>
  <table border="1" style="border-collapse:collapse; color:#c9d1d9;">
    <tr><th>Name</th><th>Email</th><th>SSN</th><th>Card</th></tr>
    <tr><td>Jane Smith</td><td>jane.smith@company.com</td><td>123-45-6789</td><td>4111 1111 1111 1111</td></tr>
    <tr><td>Bob Johnson</td><td>bob.j@acme.org</td><td>987-65-4321</td><td>5500 0000 0000 0004</td></tr>
  </table>
</body>
</html>
```

Open in Chrome via `File → Open File`. The extension runs on local files.

**Alternative: use a GitHub gist** with fake `.env` content — looks realistic in screenshots.

---

## Step 2 — Take store screenshots (free)

**Required size:** 1280×800 or 640×400 PNG/JPEG (Chrome Web Store)

**Set Chrome to exactly 1280×800:**
1. Open DevTools (`Cmd+Option+I`) → dock to right
2. Resize the browser viewport until DevTools shows 1280×800 in the top-right
3. Or install the [Window Resizer](https://chromewebstore.google.com/detail/window-resizer) extension

**Capture:** `Cmd+Shift+4` (Mac) → drag exact crop | Snipping Tool (Windows)

**Recommended 5 screenshots:**
1. The fake demo page open in Chrome — sensitive data visible, nothing redacted yet
2. Editor open with auto-detections highlighted in emerald (before redacting)
3. Editor with all redactions applied — clean black boxes over sensitive content
4. Settings panel open (shows shortcut, detection types, theme options)
5. The final exported PNG — clean, shareable version of the page

**Tips:**
- Use dark mode — looks more premium
- Zoom browser to 110% before capturing for crisper text
- Crop out browser chrome (address bar) if it looks cluttered

---

## Step 3 — Record the screen for GIF and video (free)

**Mac:**
1. Press `Cmd+Shift+5`
2. Select "Record Selected Portion"
3. Draw box tightly around browser window only (exclude dock/menu bar)
4. Click Record
5. Perform the demo flow (see script below)
6. `Cmd+Shift+5` → Stop → file saves to Desktop as `.mov`

**Windows:**
- `Win+G` → Xbox Game Bar → Record
- Or use [ShareX](https://getsharex.com) (free, can export GIF directly)

**Recording tips:**
- Move the mouse slowly and deliberately
- Pause ~1 second on each key moment
- Keep total recording under 20 seconds

### Demo flow script (15–20 seconds)

| Time | Action |
|---|---|
| 0–2s | Show demo page with fake API keys and emails visible |
| 2–4s | Press shortcut (`Alt+Shift+S`) — editor opens |
| 4–8s | Editor loads, detections auto-highlight in emerald |
| 8–11s | Click "Redact All" → black boxes replace sensitive content |
| 11–14s | Click Export/Download |
| 14–16s | Hold on the clean redacted image |

---

## Step 4 — Convert recording to GIF (free)

**Online (easiest):**
1. Go to [ezgif.com/video-to-gif](https://ezgif.com/video-to-gif)
2. Upload the `.mov` file
3. Settings: **15 fps**, width **800px**, method **FFmpeg**
4. Click Convert → then click **Optimize** → Lossy GIF
5. Download — target under 5MB

**Local (best quality):**
```bash
brew install gifski ffmpeg

# Extract frames
ffmpeg -i recording.mov -r 15 frames/frame%04d.png

# Build GIF
gifski -o pixelcloak-demo.gif --fps 15 --width 800 frames/*.png
```

**Place finished GIF at:** `apps/web/public/demo.gif`

**Add to website hero section** (`apps/web/pages/index.tsx`):
```tsx
<img
  src="/demo.gif"
  alt="PixelCloak redacting sensitive information in a screenshot"
  className="rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 w-full max-w-2xl"
/>
```

---

## Step 5 — Promo tiles for Chrome Web Store (free via Canva)

1. Go to [canva.com](https://canva.com) → Create design → Custom size
2. Create two designs:
   - Small promo tile: **440×280px**
   - Large promo tile: **920×680px**
3. Design elements:
   - Background: `#09090b` (zinc-950)
   - Accent: `#10b981` (emerald-500)
   - Icon: upload `public/icons/icon-128.png`
   - Tagline: *"Redact sensitive info before sharing"*
   - Subtext: *"Local OCR · No uploads · One-time license"*
4. Export as PNG

---

## Step 6 — Create the YouTube promo video (free)

Chrome Web Store accepts a YouTube URL for the promo video slot.

**Tools needed:**
- [Clipchamp](https://clipchamp.com) (free, built into Windows 11) or [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) (free, Mac/Windows)
- [ElevenLabs](https://elevenlabs.io) (free tier: 10,000 chars/month) for AI voiceover

**Steps:**
1. Import your screen recording from Step 3 into Clipchamp
2. Add a title card at the start: *"PixelCloak — Redact sensitive info before sharing"*
3. Go to ElevenLabs → paste the voiceover script below → download MP3
4. Drop the MP3 audio track over the recording in Clipchamp
5. Trim to ~60 seconds
6. Export as MP4
7. Upload to YouTube (can be Unlisted)
8. Paste YouTube URL into Chrome Web Store listing

**Voiceover script (~60 seconds):**
> "Sharing screenshots at work means exposing emails, API keys, passwords, and personal data — every time.
>
> PixelCloak fixes that. Press your keyboard shortcut, and PixelCloak captures the current tab and automatically detects sensitive information — emails, credit cards, API keys, SSNs, JWTs, and more.
>
> Review what was found, remove any false positives, and export a clean, redacted PNG in seconds.
>
> All processing happens entirely in your browser. No screenshots ever leave your device. No cloud uploads. No accounts required.
>
> One-time license. Three devices. Unlimited use. Try PixelCloak free — link in the description."

---

## Step 7 — Chrome Web Store submission checklist

Before submitting:

- [ ] 5 screenshots at 1280×800 PNG
- [ ] Small promo tile 440×280 PNG
- [ ] Large promo tile 920×680 PNG (optional)
- [ ] YouTube promo video URL (optional but recommended)
- [ ] Store listing description (see `docs/marketing/store-description.md` — to create)
- [ ] Privacy policy URL: `https://pixelcloak.app/privacy`
- [ ] Homepage URL: `https://pixelcloak.app`
- [ ] Support email: `support@pixelcloak.app`
- [ ] Extension ZIP or upload via Chrome Web Store Developer Dashboard

---

## Notes

- Edge Add-ons (Microsoft) accepts the same assets and has the same screenshot size requirements
- The GIF for the website is separate from store assets — higher value for conversion
- Store review typically takes 1–3 business days for new submissions
