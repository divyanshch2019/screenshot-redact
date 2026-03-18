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

---

## Growth & Marketing Strategy

### Launch sequence

1. Chrome extension approved → go live on Chrome Web Store
2. Run intro offer (see below) immediately at launch
3. Post on Reddit r/webdev same week (see draft below)
4. Submit to Product Hunt (see below) same week

---

### Intro offer — 25% off launch discount

Run a time-limited 25% discount for the first 2–3 weeks after Chrome approval.

- Reduces barrier for early adopters who haven't seen reviews yet
- Creates urgency ("launch week pricing")
- First users will leave reviews that make full-price sales easier later
- **Price:** $7.49 instead of $9.99

**How to run it:**
1. Create a Stripe coupon (no product restriction, one-time, 25% off)
2. Set `STRIPE_COUPON_ID` in Supabase secrets for both dev and prod
3. Update `NEXT_PUBLIC_SALE_LABEL` and `NEXT_PUBLIC_SALE_BADGE` env vars on Netlify
4. Pull the coupon and banner after 2–3 weeks

**Do not make this permanent** — it devalues the product and trains users to wait for sales.

---

### Product Hunt launch

Product Hunt (producthunt.com) is a daily leaderboard for new products. The top 5 products of the day are featured in a newsletter sent to 500K+ subscribers and often picked up by tech press.

**Why it matters for PixelCloak:**
- Developer/maker audience is the exact ICP
- A top-5 finish can drive 500–2,000 installs in a single day
- Social proof and backlinks

**Requirements before launching:**
- Chrome extension must be publicly live and installable
- Product page needs: tagline, description, screenshots, demo GIF, YouTube video

**Launch day logistics:**
- Best days: Tuesday, Wednesday, or Thursday (never weekend)
- New products go live at 12:01 AM Pacific — submit the night before
- First 2 hours of upvotes determine if you trend — have 10–15 supporters ready to upvote at midnight
- Reply to every comment within the first hour

**Tagline:** "Redact sensitive data from screenshots — locally, in one click"

**Product Hunt description:**
> Sharing screenshots at work always meant redacting API keys, emails, and personal data manually — every time.
>
> PixelCloak captures your browser tab, runs OCR locally, auto-detects sensitive content (emails, API keys, JWTs, SSNs, credit cards), and lets you export a clean PNG in seconds.
>
> Nothing ever leaves your device. No uploads. No cloud. Free to use — Pro unlocks unlimited exports, custom regex patterns, and advanced detectors.

---

### Reddit launch post

**When to post:** Same week Chrome extension is approved. The extension must be live and installable.

**Best subreddits (in order):**
1. r/webdev (~2M members) — primary target, developers who share API responses and logs
2. r/devops (~300K)
3. r/netsec (~500K)
4. r/sysadmin (~600K)
5. r/programming (~6M, harder to get traction — post here second if r/webdev goes well)

**Title:**
> I built a Chrome extension that auto-detects and redacts sensitive data from screenshots before you share them

**Body:**
> I kept accidentally sharing screenshots with emails, API keys, or tokens visible — usually in Slack or GitHub issues. Editing them out in Preview or Paint every time was tedious enough that I just... stopped doing it.
>
> So I built PixelCloak. It's a Chrome extension that:
> - Captures your current tab
> - Runs OCR locally (nothing leaves your browser)
> - Auto-detects emails, phone numbers, API keys, JWTs, credit card numbers
> - Lets you manually paint over anything it missed
> - Exports a clean PNG
>
> Everything runs in the browser — no uploads, no cloud, no account required for the free tier.
>
> Free tier covers the basics (emails, phones, credit cards, 5 exports/day). Pro adds SSN, custom regex patterns, unlimited exports.
>
> Would love feedback from people who share a lot of technical screenshots. What sensitive data patterns do you run into most that I might have missed?
>
> [Chrome Web Store link]

**Tips for Reddit success:**
- Lead with the personal problem, not the product
- End with a genuine question — invites comments which boost the post
- Reply to every comment in the first 2 hours
- Don't post links in the title (Reddit penalises these)
- Don't make it sound like an ad

---

### Revenue projections (12-month)

| Scenario | Monthly installs | Conversion | Monthly revenue | 12-month total |
|---|---|---|---|---|
| Pessimistic | 200 | 3% | ~$60 | ~$720 |
| Realistic | 800 | 4% | ~$320 | ~$3,800 |
| Optimistic (PH launch + Reddit traction) | 3,000 | 5% | ~$1,500 | ~$18,000 |

**Notes:**
- One-time payment model caps growth — no recurring revenue after initial purchase
- Realistic scenario assumes organic Chrome Web Store discovery only
- Optimistic requires a successful Product Hunt launch (top 5 or top 10 of the day)
- A team/site license tier ($29–$49 for 5+ seats) would significantly improve these numbers — consider adding post-launch

**Biggest lever:** Chrome Web Store reviews. Get 20+ reviews as fast as possible — it dramatically improves search ranking and conversion inside the store. Ask the first 20 users directly.

---

### Paid ads — recommendation

**Hold off initially.** Paid ads are hard to make profitable for a $9.99 one-time product:
- You need CPC < ~$3 to break even — privacy/security keywords are competitive
- No LTV from subscription means no room for high CAC

**Consider ads only after:**
- 50+ Chrome Web Store reviews (social proof needed for conversion)
- Confirmed organic conversion rate
- If adding a subscription or team tier (higher LTV makes ads viable)
