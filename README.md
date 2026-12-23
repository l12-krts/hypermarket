# HyperMarket

An all-in-one Greek supermarket helper for family and friends: compare prices across chains, browse this
week's offers, flyers and bonus-points deals, keep your loyalty cards in an Apple Wallet-style stack,
build a shopping list that finds the cheapest store, and get push notifications when something you watch
goes on sale.

- **Backend:** Python FastAPI, SQLite, APScheduler, `undetected-chromedriver` + httpx scrapers (`backend/`)
- **Frontend:** React + Vite, Tailwind v4, [krts.ui](https://www.npmjs.com/package/krts.ui), Motion, NumberFlow, installable PWA (`frontend/`)

## Screens

| Tab | What it does |
| --- | --- |
| **Αρχική** | Search every chain at once (cached results first, live scraping fills in), scan a product barcode in the store, today's top deals, this week's bonus points |
| **Προσφορές** | Offers grid (filter by chain / discount / 1+1 / points) · **Πόντοι bonus**: points deals per chain, week by week back to 26 weeks · **Φυλλάδια**: current and older weekly flyers with a swipeable viewer |
| **Κάρτες** | Wallet: scan a loyalty card (store detected from its barcode prefix), tap a card to show its barcode, full-brightness mode (white screen + wake lock), hold to delete |
| **Λίστα** | Shopping list; cheapest single store, best split across two stores, and the ideal basket |
| **Παρακολουθώ** | Watchlist with per-item alerts (sale, bonus points, target price) and the notifications inbox |

Product pages open as a sheet over any screen (`?p=<id>`), with prices per store and a price history chart.

## Sources

The daily job runs at **06:00 Europe/Athens** by default. Change it with `SCRAPE_TIME=05:30` (env) or in
`backend/app/config.py`. It scrapes every source's offers and flyers, then re-prices every watched
product, then sends alerts. Searches are served from the cache. A query not searched in the last 20 hours
also triggers a live scrape in the background, and the UI polls until it finishes.

| Source | How | Status (2026-12-06) |
| --- | --- | --- |
| sklavenitis.gr | HTTP, server-rendered (`?q=` search, `/sylloges/prosfores-hamiles-times/`, catalogues) | ✅ |
| mymarket.gr | HTTP (`/search?query=`, `/offers`, Publitas flyer) | ✅ |
| xalkiadakis.gr | HTTP (`/search?sq=`, `/label/hot·11·21·meiosi-timon`, flyer pages) | ✅ |
| synka-sm.gr | HTTP (weekly offers, dFlip flyer pages). There's no e-shop, so offers only | ✅ |
| ab.gr | Chrome (`/search?q=`, `/search/promotions` incl. **AB Plus points**, Publitas flyers) | ✅ |
| masoutis.gr | Chrome (`/categories/index/search?text=`, offers) | ✅ |
| thanopoulos.gr | Chrome (`/search/?product=`, `/offers/`, Publitas flyers) | ✅ |
| galaxias.shop | Chrome (`/search?query=`, **Extra/Bravo Bonus** points, Χρυσές Τιμές). Rate-limits fast (HTTP 429) | ✅ |
| kritikos-sm.gr | Now redirects to masoutis.gr. Κρητικός prices come from the comparison sites | ⏸ disabled |
| bazaar-online.gr | reCAPTCHA "Bot Verification" wall. HyperMarket does not bypass captchas. Prices come from the comparison sites | ⏸ disabled |
| posokanei.gov.gr | HTTP 403 to every automated client tested. Still checked daily, so the admin screen shows when it opens up. BasketSmart republishes its data | ⚠ blocked |
| basketsmart.gr | HTTP, 11 chains per search (source: posokanei) | ✅ |
| bigle.gr | HTTP, 8 chains + daily discounts | ✅ |
| zuper-market.gr | Chrome, 16 chains, **EAN barcodes** in product URLs | ✅ |

The scrapers are polite: one Chrome at a time (closed when idle), at least 1.5 s between requests to the
same site, and they stop on 403/429 instead of retrying. **Admin → Sources** shows each source's health.

When a site changes its HTML, re-save its page into `backend/tests/fixtures/` and run the tests:
`python scripts/capture.py URL tests/fixtures/x.html` for Chrome-rendered sites, plain HTTP for the others.
Then fix the parser until `pytest` passes. The saved pages belong to the shops, so the public copy of this repository leaves them out
and skips the tests that read them.

## Run locally (Windows dev)

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy ..\.env.example .env   # then set ADMIN_EMAIL, and DEV_LOGIN=true for local sign-in
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

```powershell
cd frontend
npm install
npm run dev   # http://localhost:5173, proxies /api to :8000
```

Without Google credentials, the login page offers a **dev sign-in** (email only). It's accepted only from
localhost, and only for emails on the access list (`ADMIN_EMAIL` is always allowed). Tests: `cd backend; .venv\Scripts\python -m pytest`.

## Google sign-in (when you're ready)

1. Google Cloud Console → create a project → **APIs & Services → OAuth consent screen**: External, add your app name and your email.
2. **Credentials → Create credentials → OAuth client ID → Web application.**
   - Authorized JavaScript origin: your `PUBLIC_URL` (e.g. `https://hypermarket.example.com`)
   - Authorized redirect URI: `PUBLIC_URL` + `/api/auth/google/callback`
3. Put the client id and secret in `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, set `DEV_LOGIN=false`.
4. Sign in as `ADMIN_EMAIL`, open **Ρυθμίσεις → Διαχείριση**, and add the emails of the people who may use the app.

The native app (`mobile/`) uses the same Google client and access list, so nothing changes in Google Cloud. It only needs a
server that includes `/api/auth/native/token`: update the stack before signing in on a phone.

## Deploy on the Raspberry Pi (Umbrel + Portainer)

The `Dockerfile` builds one multi-arch image: the frontend is built and served by FastAPI, with Debian's
`chromium` + `chromium-driver` for the scrapers. Google Chrome has no Linux ARM build, so Chromium is used.

1. Portainer → **Stacks → Add stack** → *Repository* (point it at this repo) or *Web editor* (paste `docker-compose.yml`).
2. Under **Environment variables**, add the values from `.env.example`: at least `ADMIN_EMAIL`, `SESSION_SECRET`, `PUBLIC_URL`.
3. Deploy. The app listens on port **8420**. Data (SQLite + push keys) lives in the `hypermarket-data` volume.

**HTTPS is required** for phones to install the PWA, use the camera scanner and receive push notifications.
On Umbrel the easiest options are a **Cloudflare Tunnel** (Umbrel app store → Cloudflare Tunnel → route a
hostname to `http://<pi>:8420`) or **Tailscale** (Funnel/Serve). Set `PUBLIC_URL` to that https address.

Memory: the compose file caps the container at 1.5 GB and gives Chromium a 512 MB `/dev/shm`. A full daily
run takes a few minutes on a Pi 4/5.

### With its own public address: Tailscale Funnel

`docker-compose.tailscale.yml` runs HyperMarket next to its own Tailscale machine, which gives it a public https address such as
`https://hypermarket.tail1a2b3c.ts.net`. No router ports, domain or tunnel app needed. Use it instead of `docker-compose.yml`.

1. **Tailscale admin console** (login.tailscale.com):
   - **DNS:** note the tailnet name (`….ts.net`), and turn on MagicDNS and **HTTPS Certificates**.
   - **Access controls:** the policy must allow Funnel. Add this if there is no `funnel` entry yet:
     `"nodeAttrs": [{"target": ["autogroup:member"], "attr": ["funnel"]}]`.
     If your auth key has a tag, put that tag in `target` instead, like `["tag:web"]`.
   - The auth key must not be *ephemeral*, or the machine disappears when it goes offline.
2. **Google:** follow *Google sign-in* above, with `https://hypermarket.<tailnet name>` as `PUBLIC_URL`.
3. **Portainer → Stacks → Add stack → Repository.** If the repository is private, turn on *Authentication* and use a GitHub
   token that can read it. Compose path: `docker-compose.tailscale.yml`. Under **Environment variables** set `TS_AUTHKEY`, `TAILNET`, `ADMIN_EMAIL`,
   `SESSION_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then deploy. The first build takes a while on a Pi.
4. Open `https://hypermarket.<tailnet name>/api/health`: it should show `{"ok":true}`. The first visit can take a minute (certificate),
   and a new public name up to 10 minutes to be found.
5. In the Tailscale console, open the machine's menu → **Disable key expiry**, or the address stops working when the key expires.

If the machine shows up as `hypermarket-1`, the name was taken: set `TS_HOSTNAME` to a free one and update the Google redirect address.
Keep the `tailscale-state` volume: it holds the machine's identity.

### iPhone notes
Web push on iOS works only for the installed app: Safari → Share → **Add to Home Screen**, then open
HyperMarket from the home screen and turn notifications on in the **Παρακολουθώ** tab.

## Loyalty cards

The cards are drawn as SVG (`frontend/src/components/CardArt.tsx`). AB Plus, MAS card, Galaxias Bonus,
ΣΥΝ.ΚΑ Bonus Card, Xalkiadakis Xtra card and Thanopoulos Bonus are recreated from the card images each
chain publishes. Sklavenitis, My Market, Κρητικός, Bazaar and Lidl publish no card artwork that could be
found, so those use brand-coloured wordmark cards.

**Store detection:** no chain publishes its card-number prefixes. HyperMarket learns them: the first 6 digits
of every saved card are remembered for that chain. The admin can also add or remove prefixes
(Διαχείριση → Προθέματα barcode καρτών).

**Brightness:** browsers can't change screen brightness. Full-brightness mode shows a white full-screen
barcode, keeps the screen awake and turns 1-D barcodes sideways. The Expo app can set the real brightness.

## Native app

`mobile/` is the Expo app for iPhone and Android: Liquid Glass on iOS 26, Cover Flow wallet, same server and accounts as the web
app. It is being built task by task; the design and plan are in `docs/superpowers/`.

**Builds** run on GitHub, so no Mac is needed:

1. Once: repository **Settings → Secrets and variables → Actions → Variables** → `EXPO_PUBLIC_API_URL` = your server's https:// address.
   It is built into the app, so changing it needs a new build.
2. Push a tag: `ios-0.1` for iPhone, `android-0.1` for Android. After these files are on `main`, the **Actions** tab also has a button.
3. Download `HyperMarket-iPhone` or `HyperMarket-Android` from the finished run (kept for 14 days) and unzip it.

**Install:** on iPhone, open the `.ipa` with AltStore or SideStore, which signs it with your own Apple ID. With a free Apple ID it must
be refreshed every 7 days, and push notifications aren't available. On Android, open the `.apk` and allow the install.
What to try on the phone: `mobile/DEVICE-CHECKS.md`.

**Development:** `cd mobile && npm ci && npm run web` shows a browser preview; `python mobile/scripts/preview-api.py --sample` is a server
with made-up products for it. The **Android check** action runs the real app in an emulator and prints screenshots. Checks: `npm run typecheck` and `npm test`.

## Project layout

```
backend/app/
  main.py            FastAPI app, scheduler, serves frontend/dist
  config.py          all settings (env vars)
  models.py          SQLModel tables
  auth.py            Google OAuth + allow-list + admin + dev login
  scrapers/          one module per source, fetch.py (httpx + Chrome), deals.py (badge → deal), text.py
  services/          catalog (ingest/search), runner (daily job, live search), alerts, push, basket
  routers/           catalog, me (watchlist/cards/lists/notifications), admin
frontend/src/
  pages/             Home, Deals, Wallet, List, Watch, Settings, Admin, Login
  components/        Sheet, ProductSheet, PriceChart, Scanner, Barcode, CardArt, Shell, ui
  lib/               api client, react-query hooks, i18n (el/en), motion tokens, push
  sw.ts              service worker: offline shell, API cache, push
```
