# Running Sales & Discounts

PixelCloak supports time-limited discounts (e.g. Black Friday) across three layers: a frontend banner, a pricing page price override, and a Stripe coupon applied at checkout. All three are controlled by environment variables — no code changes needed.

---

## How it works end-to-end

```
User visits site
  → SaleBanner shows at top (controlled by NEXT_PUBLIC_SALE_ENABLED)
  → Pricing page shows crossed-out original price + sale price
  → User clicks "Upgrade to Pro"
  → billing-create-checkout Edge Function reads STRIPE_COUPON_ID
  → Stripe applies the coupon → user pays the discounted amount
  → Webhook fires → license issued at full Pro entitlements
```

---

## Step-by-step: Setting up a Black Friday 50% off sale

### 1. Create the coupon in Stripe

1. Go to [Stripe Dashboard → Products → Coupons](https://dashboard.stripe.com/coupons)
2. Click **Create coupon**
3. Configure:
   - **Type**: Percentage discount
   - **Percent off**: 50
   - **Duration**: Once (applies to a single payment)
   - **Redemption limits**: Leave blank (unlimited) or set a cap
   - **Expiry date**: Set to the end of your sale window (e.g. Dec 1 2026)
4. Copy the **Coupon ID** (e.g. `BF2026`)

### 2. Set the backend secret

```bash
supabase secrets set STRIPE_COUPON_ID=BF2026
```

This makes the Edge Function inject the coupon into every new Stripe checkout session. The actual charge will be $4.99 instead of $9.99.

To end the sale on the backend:
```bash
supabase secrets unset STRIPE_COUPON_ID
```

### 3. Set the frontend env vars

In **Netlify** (Site settings → Environment variables) and in your local `.env.local`:

```env
NEXT_PUBLIC_SALE_ENABLED=true
NEXT_PUBLIC_SALE_LABEL=Black Friday — Limited time 50% off on PixelCloak Pro
NEXT_PUBLIC_SALE_BADGE=Black Friday
NEXT_PUBLIC_SALE_PRICE=4.99
NEXT_PUBLIC_SALE_LINK=/pricing
```

Trigger a Netlify redeploy after setting env vars.

To end the sale on the frontend: set `NEXT_PUBLIC_SALE_ENABLED=false` and redeploy.

---

## Environment variable reference

| Variable | Where | Description |
|---|---|---|
| `NEXT_PUBLIC_SALE_ENABLED` | Netlify / `.env.local` | `true` to show banner and sale pricing, `false` to hide |
| `NEXT_PUBLIC_SALE_LABEL` | Netlify / `.env.local` | Text shown in the banner |
| `NEXT_PUBLIC_SALE_BADGE` | Netlify / `.env.local` | Badge text on the Pro card (e.g. `Black Friday`) |
| `NEXT_PUBLIC_SALE_PRICE` | Netlify / `.env.local` | Discounted price shown on pricing page (display only) |
| `NEXT_PUBLIC_SALE_LINK` | Netlify / `.env.local` | Where "Get the deal →" links to (default `/pricing`) |
| `STRIPE_COUPON_ID` | Supabase secrets | Stripe coupon ID — when set, applied to every checkout session |

> **Important**: `NEXT_PUBLIC_SALE_PRICE` is display-only. The actual charge is determined by Stripe via `STRIPE_COUPON_ID`. Always keep both in sync.

---

## Turning a sale on/off checklist

### Turn ON
- [ ] Create coupon in Stripe dashboard, note the Coupon ID
- [ ] `supabase secrets set STRIPE_COUPON_ID=<id>`
- [ ] Set `NEXT_PUBLIC_SALE_ENABLED=true` + sale vars in Netlify
- [ ] Redeploy Netlify

### Turn OFF
- [ ] Set `NEXT_PUBLIC_SALE_ENABLED=false` in Netlify
- [ ] `supabase secrets unset STRIPE_COUPON_ID`
- [ ] Redeploy Netlify
- [ ] (Optional) Delete or expire the Stripe coupon so it can't be reused

---

## Running other types of discounts

- **Fixed amount off** (e.g. $3 off): Create a coupon with fixed amount, set `NEXT_PUBLIC_SALE_PRICE=6.99`
- **Promo code** (user enters a code): Use Stripe Promotion Codes instead of coupons. Update the Edge Function to pass `allow_promotion_codes: true` instead of `discounts`, and remove the banner — users apply the code at checkout.
- **Limited redemptions** (first 100 customers): Set redemption limit on the Stripe coupon.
