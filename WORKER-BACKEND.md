# YAQUB Unrestricted Browser setup

YAQUB includes a separate **Unrestricted Browser** tab. It is protected by a password checked by the Cloudflare Worker. The password is stored as a Cloudflare Worker secret, never in the public HTML or JavaScript.

## One-time setup

1. Make sure Cloudflare Browser Run (Browser Rendering) is available for the Cloudflare account.
2. From the project folder, run:

   ```bash
   npx wrangler secret put UNRESTRICTED_BROWSER_PASSWORD
   ```

   When Wrangler prompts for the value, enter the password you chose for the Unrestricted Browser. Do not put it in `index.html`, `browser.js`, `wrangler.jsonc`, GitHub, or any other public file.

3. Install and deploy:

   ```bash
   npm install
   npm run deploy
   ```

4. Open YAQUB and select **Unrestricted** in the left navigation. Enter the password to unlock the tab.
5. Enter a public HTTPS website and choose **Launch browser**. Cloudflare opens the remote Chromium Live View in a separate tab.
6. When finished, return to YAQUB and choose **End session**, then **Lock browser**.

## Security details

- The Worker verifies the password and issues an eight-hour, signed, `HttpOnly`, `Secure`, `SameSite=Strict` session cookie.
- The browser launch and close API routes reject requests without a valid signed session. Hiding the tab in the frontend is not the security boundary; the Worker check is.
- Login attempts use the project's `LIMIT` rate limiter.
- The password is configured with a Worker secret and is not shipped in this ZIP.
- Never share a Cloudflare Live View URL. It is a temporary access credential.

## What “Unrestricted Browser” means

This uses a real remote Chromium browser rather than YAQUB's normal iframe. It can load many websites that block embedding, but it is not a promise that every site will work. Cloudflare Browser Run guardrails still limit navigation to public HTTPS websites and supported public domains; sites may also require their own login, CAPTCHA, consent, or may block automation. It does not bypass website access restrictions.

## Usage notes

- The project keeps the Browser Run session alive for up to five minutes and rate-limits new launches to one per minute.
- Cloudflare Browser Run usage limits and billing depend on the Cloudflare plan. Check the Cloudflare dashboard for current usage.
- The normal YAQUB Browser, Games, Apps, Music, and Themes tabs remain available without the Unrestricted Browser password.

## API checks

- `GET /api/health` checks that the Worker is online.
- `POST /api/unrestricted/login` checks the password and sets the private session cookie.
- `GET /api/unrestricted/status` checks whether the browser tab is unlocked.
- `POST /api/unrestricted/logout` clears the session cookie.
- `POST /api/browser/session` starts a remote Chromium session and requires the signed cookie.
- `POST /api/browser/close` closes a remote session and requires the signed cookie.
