# HyperMarket native app: design

Date: 2026-12-23 · Status: approved 2026-12-23, after trying the interactive prototype
(https://claude.ai/artifact/6XxhhjGTHe9KmqiiGpWHQQ), which is the reference for layout and motion

## 1. Goal

A native iOS and Android client for HyperMarket, for family and friends, using the existing FastAPI
server. It should feel like an app Apple could have made: Liquid Glass controls, calm system-like motion,
and one showpiece, the 3D wallet.

**It succeeds when** you can open the wallet and have a scannable, full-brightness barcode in three taps,
search or scan a product with one thumb, and tick off a shopping list, in Greek or English, light or dark.

### Decisions from the interview

| Topic | Decision |
|---|---|
| iPhone install | Sideloaded, no paid Apple account |
| Platforms | iOS first with Liquid Glass; Android well made with solid surfaces |
| Scope | Everything except Admin |
| Server | Live HTTPS address with Google sign-in |
| Alerts | Background checks that show local notifications |
| Navigation | Bottom: Home, Deals, List + search button. Top: wallet left, title centre, notifications right |
| Wallet / notifications | Full screen, growing out of the tapped button |
| Look | Clean: neutral grouped surfaces, green only for prices, savings and the primary action |
| Wallet motion | Cover Flow |
| Overall motion | Calm and system-like |
| Card tap | First tap shows the barcode, second tap turns on full brightness |
| Watchlist | Inside the notifications window |
| Fonts | System font for text, Allo GR for prices and big numbers |
| Search | Native search with a barcode scan button |
| Settings | Bottom of Home |
| Theme | Follows the phone, with an override in Settings |

### Not in version 1

Admin, home-screen widgets, Apple Wallet passes, real push, iPad-specific layouts, App Store release.

## 2. Approach

| Option | Trade-off |
|---|---|
| **A. Expo app in `mobile/`, native system parts + custom content (chosen)** | Real iOS 26 tab bar, sheets, search and zoom transition; everything else in React Native. Best match for "calm and system-like". Some of these APIs are new. |
| B. Everything custom-drawn (Skia/Reanimated) | Identical on both platforms, but imitated glass never matches the real thing. |
| C. Wrap the web app in a native shell | Fastest, but keeps web scrolling and gestures, which defeats the purpose. |

**Stack:** Expo SDK 58 (React Native 0.88, iOS 16.4+, Android 7+), TypeScript, Expo Router, Reanimated,
Gesture Handler, `expo-glass-effect`, TanStack Query, `react-native-svg`, `expo-image`.

`mobile/` is self-contained. API types and the el/en strings are copied from `frontend/src/lib`, not shared,
so the web build and the Dockerfile stay untouched. The cost is that API changes must be made in two places.

## 3. Screens

```
Root stack
├─ sign-in
├─ (tabs)              native tab bar
│   ├─ Home   Αρχική
│   ├─ Deals  Προσφορές   segments: Offers · Bonus points · Flyers
│   ├─ List   Λίστα
│   └─ Search             separate glass circle (search role)
├─ wallet              full screen, zooms from the top-left button
│   ├─ add-card        sheet: scan → details
│   └─ barcode         full-brightness mode
├─ notifications       full screen, zooms from the top-right button; segments: Alerts · Watching
├─ product/[id]        native sheet, half height → full height
├─ scan                full-screen camera
├─ flyer/[id]          full-screen pager, zooms from its cover
└─ settings            pushed from the bottom of Home
```

**Top bar (Home, Deals, List).** 44 pt glass circles left and right, title centred. Unread alerts show a red
badge. This is the app's own bar, not the system header: Expo documents visual glitches when the zoom
transition is used between screens with native headers. Content fades out softly beneath it. Search is the exception:
the system search field needs the system header, so Search has its title there and no wallet or notification button.

**Home.** Top deals rail, this week's bonus points, last update time, then the profile and Settings row.

**Deals.** The three web sections with the same filters. Offers is a two-column grid. Bonus keeps the
week-by-week stepper (26 weeks). Flyers open in a pager with pinch to zoom, or in a web view when a chain
only offers an embedded viewer.

**List.** Add field with product suggestions; swipe to delete; quantity stepper; ticked items settle to the
bottom. The cheapest store is a summary card that expands to the other stores, the best pair and the ideal basket.

**Search.** The glass circle expands into the system search field. Recent and suggested searches fill the
screen; results appear from cache first and update while live scraping runs. The scan button is a glass circle
floating directly above the right end of the field, because the system field has no documented slot beside it.

**Product.** Image, best price, Watch and Add to list, price per store, history chart with drag to inspect.

**Notifications.** Alerts are marked read when viewed. Watching has per-item switches for sales and points,
a target price, and swipe to remove.

## 4. Wallet

- Horizontal Cover Flow. The centre card is flat and full size; neighbours turn about 60° on the Y axis, sit
  further back and overlap. Rotation follows the finger continuously and passes through flat at the centre.
- Swipe with momentum, snapping to the nearest card with a critically damped spring and one light haptic tick
  per card. Tapping a side card brings it to the centre.
- **First tap:** the card rises, the others recede, and a white barcode panel slides out beneath it.
- **Second tap (on the barcode):** a full white screen, real maximum brightness, and the screen stays awake;
  1-D barcodes turn sideways. Brightness is restored on close, when the app goes to the background, and on error.
- Delete is hold-to-confirm. Adding a card scans it, detects the store and shows a live preview.
- Cards are cached on the phone, so **the wallet works with no signal**.
- The web app's card art is rendered once to 3x images that ship with the app, so it matches exactly and stays cheap to
  animate. The holder's name and the last four digits are drawn on top as text.
- One card: centred, no carousel. No cards: an empty state with the scan action.

## 5. Look and motion

- **Colour:** the web tokens (`--bg`, `--card`, `--accent`…) in light and dark. Purple stays reserved for bonus points.
- **Glass** only on floating controls: tab bar, top buttons, scan button, wallet controls. Never on content,
  and never glass on glass.
- **Fallbacks:** iOS below 26, Android, and Reduce Transparency get solid surfaces with a hairline border.
- **Type:** system text styles that follow the phone's text size. Allo GR for prices, with fixed-width digits.
- **Shape:** 22 pt grouped cards, 12 pt image tiles, continuous corners on iOS.

| Moment | Motion |
|---|---|
| Wallet, notifications and flyers open | iOS 18+: native zoom from the button or cover, can be interrupted and dragged closed. Older iOS and Android: short scale and fade |
| Product, add card | Native sheet |
| Tabs | System behaviour; the bar shrinks on scroll down |
| Press | Scale to 0.97 at once; springs back |
| List tick / reorder | Critically damped spring, about 350 ms |
| Prices changing | Short cross-fade, no rolling digits |
| Lists appearing | One fade on first load only |

Animations run on the UI thread and use only transform and opacity. With **Reduce Motion**, Cover Flow becomes a flat
pager and zooms become fades. Haptics: card snap, list tick, scan success, hold-to-delete.

## 6. Server changes

All additive. The web app's cookie sign-in keeps working unchanged.

1. `GET /api/auth/google/login?client=native&challenge=…` starts the normal Google flow. The callback then
   redirects to `hypermarket://auth?code=…` instead of the site. Errors return as `hypermarket://auth?error=…`.
2. `POST /api/auth/native/token` exchanges the code and its PKCE verifier for a bearer token. Codes are stored
   hashed, work once and expire after 60 seconds.
3. `current_user` also accepts `Authorization: Bearer …`. The allow-list is checked on every request, as today.
4. Logout deletes the token.

New tables: `ApiToken` (SHA-256 hash only, user, created, last used; expires after 180 days unused) and
`NativeLoginCode`. PKCE matters because another app could claim the `hypermarket://` address. The redirect
target is fixed in code, never taken from the request. No Google Cloud change is needed, because Google still
returns to the same server address.

On the phone, the token is kept in the Keychain / Android Keystore. A 401 or 403 from HyperMarket itself signs out and
clears the cache. The same codes from anything in between (shop Wi-Fi login pages, the tunnel) do not, so a bad network
can never empty the wallet.

## 7. Data, offline and errors

- TanStack Query with the same keys and polling rules as the web app. The cache is saved on the phone.
- **Offline:** wallet, list, watchlist and last-seen deals open from cache, with a small "offline" note. List
  ticks made offline are sent when the signal returns, provided the app hasn't been closed in the meantime.
- Failed changes roll back and show a short message. Failed loads show a retry, never an empty screen.
- **Alerts:** a background task asks for `/notifications` about every hour at most and shows a local notification
  for each new unread alert, or one summary when there are more than three. The first run only records a starting
  point. Tapping opens the product. iOS chooses when this runs, often overnight, and it stops if the app
  is swiped away. Settings explains this.

## 8. Building and installing

- **iPhone:** a GitHub Actions workflow, started by hand or by pushing an `ios-*` tag, on `macos-26` (Xcode 26.6), produces an unsigned `.ipa`,
  which your sideloading tool signs. A second variant is a development build that loads code live from this PC.
- **Android:** a Linux workflow produces an `.apk`. This PC has no Android SDK.
- The server address comes from the repository variable `EXPO_PUBLIC_API_URL`.
- Limits: free Apple IDs need the app re-signed every 7 days. The repo is private, so Mac builds use the
  account's included Actions minutes, and Mac minutes count for more than Linux ones.

## 9. Testing

- **Server (pytest):** code reuse, expiry, wrong verifier, removed user, logout, and cookie sign-in unchanged.
- **App (Jest):** Cover Flow maths, barcode format mapping, price and date formatting, alert de-duplication, API client.
- **On this PC:** type check, iOS and Android bundles, and layout and flows in Expo's web preview, light and dark.
- **Only on a real iPhone:** Liquid Glass, zoom transition, camera, brightness, haptics, background alerts and
  frame rate. This PC can't run iOS, so you will need to check these from a list I provide.

## 10. Order of work

1. Server sign-in and tests
2. App foundation: theme, strings, API client, sign-in, navigation, top bar
3. Cover Flow, then the **first iPhone build**, to prove glass, zoom, 3D cards and sideloading before more is built on them
4. Rest of the wallet: barcode, full brightness, adding and deleting cards
5. Home, product sheet, search and scan
6. Deals and flyers
7. List
8. Notifications, watchlist, background alerts, settings
9. Motion, accessibility and dark mode pass; app icon variants from the existing icon; README

## 11. Risks

| Risk | Plan |
|---|---|
| Zoom transition is an alpha API with a reported delay of about 1 s on rapid open/close | Tested in step 3. Fallback: a custom Reanimated expand from the button |
| Unsigned build or re-signing breaks something | Tested in step 3, before most of the work |
| 3D cards cut through each other on iOS | Tested in step 3. Fallback: smaller angles with no overlap in depth |
| Mac build minutes run out | Use the development build for daily work; build releases only when needed |

## 12. Needed from you

- The live server address, before the first build.
- Deploying the server change through Portainer, before sign-in works on the phone.
- Permission to push a branch, since GitHub Actions builds from pushed code.
