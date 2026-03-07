# Supabase Email Setup via Resend SMTP

Configure Supabase to send magic-link auth emails and custom transactional emails through Resend.

---

## 1. Prerequisites

- Resend account at [resend.com](https://resend.com)
- Domain verified in Resend (e.g. `pixelcloak.app`)
- `RESEND_API_KEY` from Resend dashboard

---

## 2. Configure SMTP in Supabase

Go to **Supabase Dashboard → Project Settings → Auth → SMTP Settings**.

Enable custom SMTP and enter:

| Setting       | Value                  |
|---------------|------------------------|
| SMTP Host     | `smtp.resend.com`      |
| Port          | `587`                  |
| Username      | `resend`               |
| Password      | `<your RESEND_API_KEY>` |
| Sender email  | `login@pixelcloak.app` |
| Sender name   | `PixelCloak`           |

---

## 3. Set the Magic Link Email Template

Go to **Supabase Dashboard → Auth → Email Templates → Magic Link**.

Paste the contents of `docs/email/pixelcloak-auth-email.html` into the HTML body field.

Use `{{ .ConfirmationURL }}` as the href for the sign-in button — Supabase substitutes this automatically.

Subject line:

```
Sign in to PixelCloak
```

---

## 4. Purchase Confirmation Email

The purchase confirmation email (`docs/email/pixelcloak-purchase-email.html`) is sent by the `webhooks-payment` Edge Function via the Resend HTTP API.

It does not go through Supabase SMTP — it is sent directly using `RESEND_API_KEY` and the `EMAIL_FROM` env var (`noreply@pixelcloak.app`).

Ensure both are set in `supabase/.env`:

```
RESEND_API_KEY=re_...
EMAIL_FROM=noreply@pixelcloak.app
```

---

## 5. Test the Flow

1. Go to `/login` on the site
2. Enter an email address and submit
3. Check that a magic-link email arrives from `login@pixelcloak.app`
4. Click the link — you should be redirected to `/account`
5. Complete a test purchase (Stripe test mode) and verify the confirmation email arrives from `noreply@pixelcloak.app`
