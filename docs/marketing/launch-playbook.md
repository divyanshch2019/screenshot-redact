# PixelCloak Launch Playbook

Launch date target: **Wednesday March 25, 2026**

---

## Overview

| Platform | Type | When | Priority |
|---|---|---|---|
| Product Hunt | Launch | 12:01 AM PST tonight | 🔴 Critical |
| Reddit r/webdev | Post | 9 AM EST Wednesday | 🔴 Critical |
| AlternativeTo | Listing | Wednesday afternoon | 🟡 High |
| Reddit r/netsec | Post | Thursday morning | 🟡 High |
| Reddit r/devops | Post | Thursday afternoon | 🟢 Medium |
| Reddit r/sysadmin | Post | Friday morning | 🟢 Medium |
| Hacker News (Show HN) | Post | Wednesday evening | 🟢 Medium |

---

## 1. Product Hunt

### Setup (do tonight before midnight)

1. Go to **producthunt.com** → sign in or create account
2. Click **Submit a product**
3. Fill in:

**Name:** PixelCloak

**Tagline:**
```
Redact sensitive data from screenshots — locally, in one click
```

**Description:**
```
I kept accidentally sharing screenshots with API keys, emails, and tokens visible in Slack and GitHub issues. Every time I had to stop, open an image editor, manually blur things out, re-export — it was tedious enough that I just stopped doing it properly.

So I built PixelCloak.

It's a browser extension that captures your current tab, automatically detects sensitive data, and lets you export a clean redacted PNG — all without anything leaving your browser.

What it detects automatically:
→ Emails, phone numbers, credit cards (free)
→ API keys, JWTs, SSNs, custom regex patterns (Pro)

Why local-only matters:
Most screenshot tools upload your image to process it. PixelCloak runs everything in the browser — OCR, detection, redaction. Your screenshots never touch a server.

Free forever for basic use (5 exports/day). Pro is a one-time $9.99 — no subscription.

Available on Chrome, Edge, and Firefox.
```

**Links:**
- Website: `https://pixelcloak.app`
- Chrome: `https://chromewebstore.google.com/detail/pixelcloak/higgjhajecfcmdkejpcibicolddgfldi`
- Firefox: `https://addons.mozilla.org/en-US/firefox/addon/pixelcloak-redact/`
- Edge: `https://microsoftedge.microsoft.com/addons/detail/pixelcloak/hnhnekfoiehpfhmjmfialfhicmjbjbji`

**Thumbnail:** Use your 128×128 extension icon or the 440×280 promo tile

**Gallery:** Upload your 5 store screenshots (1280×800)

**Video:** `https://youtu.be/KmAf19_VqFs`

**Topics:** Browser Extensions, Privacy, Developer Tools, Productivity

**Schedule:** Set to launch today — goes live at 12:01 AM PST

### During launch day (critical)

- **Within 5 minutes of going live:** Post your maker comment (copy below)
- **All day:** Reply to every single comment — even a short "thanks, good question" counts
- **Don't** ask people to upvote directly — Product Hunt prohibits it and can penalise the listing

**Maker comment (post immediately at 12:01 AM):**
```
Hey PH! Maker here.

The thing that pushed me to build this: I was doing a code review and noticed
someone had pasted an AWS access key in a screenshot. It was in the PR for 3
days before anyone caught it.

PixelCloak auto-detects patterns like that before you share. Everything runs
locally — no uploads, no cloud, nothing leaves your browser.

Happy to answer any questions about how it works or what's on the roadmap!
```

---

## 2. Reddit

### Rules that apply to all subreddits
- Lead with the problem you personally had — not the product
- End with a genuine question to invite comments
- Reply to every comment in the first 2 hours — Reddit algo rewards engagement
- Don't post the same text verbatim across subreddits — vary the angle
- Don't post to multiple subreddits on the same day — space them out
- Never say "upvote if you find this useful" — instant credibility killer

---

### r/webdev — Wednesday 9 AM EST (primary post)

**Title:**
```
I built a browser extension that auto-redacts sensitive data from screenshots before you share them
```

**Body:**
```
I share a lot of screenshots at work — API responses, error logs, GitHub issues. And I kept
accidentally leaving emails, API keys, or tokens visible.

Editing them out in Preview every time was annoying enough that I just... stopped doing it
properly. Which is worse.

So I built PixelCloak. It's a Chrome/Edge/Firefox extension that:
- Captures your current tab
- Runs OCR locally (nothing leaves your browser)
- Auto-detects emails, phone numbers, API keys, JWTs, credit card numbers
- Lets you manually paint over anything it missed
- Exports a clean PNG

Everything runs in the browser — no uploads, no cloud, no account required for free tier.

Free: emails, phones, credit cards, 5 exports/day
Pro: SSN, custom regex patterns, unlimited exports — one-time $9.99

Would love feedback. What sensitive data patterns do you run into most that I might have missed?

[Chrome](link) | [Firefox](link) | [Edge](link)
```

---

### r/netsec — Thursday morning

**Title:**
```
Built a local-only screenshot redaction tool for sharing sensitive data safely
```

**Body:**
```
Quick background: I got tired of seeing API keys and tokens accidentally included in
screenshots shared on Slack or in GitHub PRs.

PixelCloak is a browser extension that detects and redacts sensitive data before you share:
- API keys (Stripe, AWS, GitHub tokens, generic patterns)
- JWTs
- Emails, phone numbers, SSNs, credit card numbers
- Custom regex patterns for anything else

The key thing for this community: everything is local. No screenshot data ever leaves your
browser. No cloud OCR, no uploads, no server processing. The extension has minimal permissions
— activeTab, storage, scripting only.

Source is available for review. Happy to answer questions about the detection approach or the
permission model.

[pixelcloak.app](https://pixelcloak.app)
```

---

### r/devops — Thursday afternoon

**Title:**
```
Tired of accidentally sharing API keys in screenshots — built a tool to auto-redact them
```

**Body:**
```
How many times have you shared a screenshot in Slack and realised 10 minutes later there was
a token visible in it?

Built PixelCloak — a browser extension that captures your tab, auto-detects things like API
keys, AWS credentials, JWTs, and emails, then lets you export a clean redacted PNG. Runs
entirely locally, nothing uploaded anywhere.

Useful for sharing monitoring dashboards, deployment logs, or any internal tooling where
credentials can appear in the UI.

Free tier covers the basics. What cloud-specific patterns would be useful to add?
(Currently detects: Stripe, AWS access keys, GitHub tokens, generic service key patterns)

[pixelcloak.app](https://pixelcloak.app)
```

---

### r/sysadmin — Friday morning

**Title:**
```
I built a free tool to redact sensitive data from screenshots before sharing with vendors or clients
```

**Body:**
```
Scenario I kept running into: need to share a screenshot with a vendor for support, but the
screenshot has internal IPs, usernames, or account numbers in it.

PixelCloak is a browser extension that auto-detects and redacts sensitive info — emails, phone
numbers, account numbers, and more — before you share. Everything runs locally in the browser,
nothing uploaded.

Manual redaction canvas if you need to cover anything it misses. Export as a clean PNG.

Free for 5 exports/day. No account needed.

What patterns would be most useful for this community? Internal IPs, hostnames, AD usernames?

[pixelcloak.app](https://pixelcloak.app)
```

---

### Hacker News (Show HN) — Wednesday evening

**Title:**
```
Show HN: PixelCloak – Browser extension that redacts sensitive data from screenshots locally
```

**Body:**
```
I built PixelCloak after seeing too many screenshots with API keys and tokens accidentally
included in GitHub PRs and Slack messages.

It captures your current tab, runs local OCR to extract text positions, detects sensitive
patterns (emails, API keys, JWTs, credit cards, SSNs), and lets you export a redacted PNG.
Everything runs in the browser — no uploads, no server processing.

Tech: Chrome/Edge/Firefox extension (MV3/MV2), TypeScript, Canvas API for rendering,
DOM text extraction for detection, Zustand for state.

Would be curious what detection patterns others would find useful.

https://pixelcloak.app
```

**HN rules:**
- HN is strict — no marketing language, keep it technical
- "Show HN" posts are for things you built — this qualifies
- Best time: Wednesday 8–10 AM EST or 6–8 PM EST
- Don't post on a Monday (too competitive)

---

## 3. AlternativeTo

### Steps
1. Go to **alternativeto.net**
2. Click **Add application**
3. Fill in:

**Name:** PixelCloak

**Tagline:**
```
Privacy-first screenshot redaction — runs entirely in your browser
```

**Description:**
```
PixelCloak is a browser extension that automatically detects and redacts sensitive
information from screenshots before you share them. Unlike cloud-based tools, all
processing happens locally — your screenshots never leave your device.

Detects emails, phone numbers, credit cards, API keys, JWTs, SSNs, and custom regex
patterns. Includes a manual redaction canvas for anything the auto-detection misses.
Export as a clean PNG in seconds.

Free tier available. Pro is a one-time $9.99 payment — no subscription.
```

**Platform:** Browser Extension

**License:** Freemium

**Website:** `https://pixelcloak.app`

**Tags:** screenshot, privacy, redaction, browser extension

### After submitting — add as alternative to:
Search each of these on AlternativeTo and add PixelCloak as an alternative:
- Snagit
- Greenshot
- Lightshot
- ShareX
- CleanShot X
- Skitch

---

## 4. Other directories (low effort, do when you have 10 minutes)

| Site | What to do |
|---|---|
| **extension.dev** | Submit at extension.dev/submit |
| **extlist.com** | Submit your Chrome store URL |
| **there's an extension for that** | theresanextensionforthat.com — submit |
| **Saashub** | saashub.com — add as alternative to screenshot tools |

---

## 5. Timing summary

```
Tonight (March 24):
  23:59 — Submit Product Hunt listing, schedule for 12:01 AM

Wednesday March 25:
  00:01 AM PST — PH goes live, post maker comment immediately
  09:00 AM EST — Post r/webdev
  Evening      — Post Show HN

Thursday March 26:
  09:00 AM EST — Post r/netsec
  14:00 EST    — Post r/devops
  Afternoon    — Submit AlternativeTo listing

Friday March 27:
  09:00 AM EST — Post r/sysadmin
  Spare time   — Submit to extension directories
```

---

## 6. What to track

After 1 week, check:
- Chrome Web Store install count (Chrome Developer Dashboard)
- Product Hunt final ranking and visit count
- pixelcloak.app traffic (Netlify Analytics or add Plausible)
- Any purchases from the launch discount

---

## 7. Discount reminder

The 25% launch discount is already live (`STRIPE_COUPON_ID` set in prod Supabase).
Turn it off after 2–3 weeks via:
```bash
supabase secrets set STRIPE_COUPON_ID="" --project-ref uslwvsggmnmnpycrcjjx
```
And disable the banner in Netlify:
```bash
netlify env:set NEXT_PUBLIC_SALE_ENABLED false --site 21261401-13e4-463e-bcfb-44028d74d207
```
Then redeploy.
