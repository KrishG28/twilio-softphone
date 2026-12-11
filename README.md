# Twilio Voice Web Softphone

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/KrishG28/twilio-softphone-agy)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Last Changed:** 2026-12-11 15:20 PST

A browser-based phone application built on Twilio Voice and Cloudflare Workers (with Static Assets). It connects to a Twilio phone number so you can make and receive calls from a web browser, manage voicemails, and send automated SMS replies when calls are missed.

---

## What It Does

- **Browser Calling:** Place outbound calls and answer incoming calls to your Twilio number directly in your web browser.
- **Missed-Call Auto-Reply (SMS):** If an incoming call is not answered within 20 seconds (or is busy/declined), the system automatically sends a configurable text message back to the caller.
- **Voicemail Recording & Playback:** Unanswered callers are prompted to leave a voice message after a spoken or recorded greeting. Voicemails can be played, downloaded, or deleted from the in-app **Voicemails** tab.
- **Owner SMS Notifications:** Sends an SMS alert to your mobile number whenever a call is missed or a new voicemail is recorded.
- **Call Log & Contacts:** View inbound, outbound, and missed call history synced from Twilio, and store frequently dialed contacts in the browser.
- **Automatic Twilio Setup:** Enter your Twilio Account SID and Auth Token, and the app takes care of the required configuration on Twilio. *(Technical details: the app automatically generates the API Key and Secret, creates the TwiML application, links the voice webhook to your Twilio phone number, and saves the configuration to Cloudflare KV.)*
- **Passcode Protection:** Access to the softphone interface is protected by an `APP_PASSCODE` stored in Cloudflare Worker secrets.

---

## Setup Guide (Cloudflare Workers)

### Option 1: 1-Click Deploy to Cloudflare (No CLI Required)

1. Click the **Deploy to Cloudflare** button at the top of this page.
2. Sign in to your free Cloudflare account and authorize GitHub access so Cloudflare can clone this repository into your account.
3. When prompted during setup:
   - Enter your chosen **`APP_PASSCODE`** (16+ characters recommended; this locks your softphone login screen).
   - Cloudflare automatically creates and binds the `SOFTPHONE_CONFIG` KV namespace and builds the app.
4. Once deployment finishes, open your new `*.workers.dev` URL.
5. Sign in with your `APP_PASSCODE`, open the **Settings** tab, and enter:
   - **Twilio Account SID** (`AC...`, found on the main Twilio Console dashboard)
   - **Twilio Auth Token** (found below your Account SID on the Twilio Console dashboard)
   - **Your Cell Phone Number** *(optional, for receiving missed-call and voicemail SMS notifications)*
   - **Twilio Business Phone Number** *(optional, leave blank to auto-detect the active number in your Twilio account, or specify one if you own multiple numbers)*
6. Click **Save & Connect**. The app verifies your credentials, configures Twilio, saves the generated keys into your `SOFTPHONE_CONFIG` KV namespace, and activates the dialer.

### Option 2: Deploy via Wrangler CLI

```bash
# 1. Install root and client dependencies, then build the frontend
npm install
npm run build

# 2. Deploy the Worker and static assets (Wrangler provisions the KV namespace automatically)
npm run deploy

# 3. Set your login passcode secret
npx wrangler secret put APP_PASSCODE
```

Optional environment variables (`SESSION_SECRET`, `MISSED_CALL_SMS_BODY`, `MISSED_CALL_VOICE_GREETING`) can be configured under **Workers &amp; Pages &gt; Settings &gt; Variables and Secrets** in the Cloudflare Dashboard, or customized directly in the app's **Settings** tab.

---

## Architecture

- **Frontend:** React 19 + Vite (`client/`), served via Cloudflare Workers Static Assets (`[assets]` in [`wrangler.toml`](wrangler.toml)).
- **Worker Entrypoint & API Handlers:** [`src/worker.js`](src/worker.js) dispatches `/api/*` requests to modular handlers in `functions/api/` for access token generation (`/api/token`), TwiML webhooks (`/api/voice`, `/api/call-status`, `/api/voicemail`), call logs (`/api/calls`), voicemail listings (`/api/recordings`), authenticated audio streaming (`/api/recording-audio`), greeting audio (`/api/greeting-audio`), settings (`/api/settings`), and automated Twilio provisioning (`/api/setup`).
- **Configuration Storage:** Cloudflare Workers KV (`SOFTPHONE_CONFIG`) with automatic fallback to Worker environment variables/secrets.
- **Voice Protocol:** WebRTC via `@twilio/voice-sdk` (`Twilio.Device`).

---

## Security, Audio Proxy & Compliance Notes

### Server-Side Voicemail Audio Proxy
Twilio voicemail recordings (`Recordings/${sid}.mp3`) require authentication with your Twilio account credentials. This project includes a server-side proxy (`GET /api/recording-audio?sid=RE...`):
- Twilio credentials remain on the server and are never exposed to the browser.
- Supports HTTP `Range` requests (`206 Partial Content`) for audio scrubbing on desktop and iOS Safari.
- Streams audio with `Cache-Control: private, no-store`.

### Twilio Webhook Verification
Incoming webhook requests to `/api/voice`, `/api/call-status`, `/api/voicemail`, and `/api/voicemail-status` are verified against `X-Twilio-Signature` using HMAC-SHA1 with your `TWILIO_AUTH_TOKEN`.

### Twilio Trial Accounts & US A2P 10DLC (SMS)
- **Trial Accounts:** Twilio trial accounts can only place outbound calls or send SMS to numbers verified under **Phone Numbers &gt; Verified Caller IDs** in the Twilio Console.
- **US SMS Delivery:** Automated missed-call SMS sent to US numbers via 10-digit long codes require Twilio A2P 10DLC registration or a verified Toll-Free number. Inbound/outbound voice calling and voicemail recording operate independently of A2P SMS registration.

---

## Local Development & Testing

```bash
# 1. Install dependencies and build the frontend
npm install
npm run build

# 2. Optional: copy .dev.vars.example to .dev.vars and set APP_PASSCODE for local auth
cp .dev.vars.example .dev.vars

# 3. Start the local Cloudflare Worker dev server
npm run worker:dev

# 4. Run the automated unit & security test suites
npm test
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
