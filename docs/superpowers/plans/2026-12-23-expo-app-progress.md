# SDD ledger — plan: docs/superpowers/plans/2026-12-23-expo-app.md
Setup: branch native-app in place (plan names the branch; no worktree because backend/.venv lives here). Spec read.
Pre-flight:
- T1→T2: issue_code/redeem_code/issue_token/user_id_for_token/revoke_token — match
- T2→T4: token exchange {code, verifier}→{token,user}; login client/challenge — match
- T3→T5..16: useTheme/usePrefs/useI18n/Txt/Price/Press — match
- T3→T6: spring, SNAP — match
- T4→T5+: hooks same names as web; useSession — match. T4 cache key 'chains' etc — match
- T5→T9..12: Glass/GlassButton/ScreenBar/toast/Empty — match
- T9→T11: Scanner + PRODUCT_FORMATS — match
- T10→T11,12: ProductRow, BonusRow, openProduct, DealPill — match
- T9 HoldButton is created in T9 but T8's panel uses hold-to-delete — Ruling: build HoldButton in T9 and add it to the panel there; T8 ships the panel without delete — cost if wrong: none, order only
Task 1: complete (commits b8e3478..b8570e0, tests: bash -c 'cd backend && .venv/Scripts/python -m pytest -q' → 37 passed, 1 warning in 0.30s)
Task 2: Ruling: 48 tests, not 47 — added a used-code test at HTTP level — cost if wrong: none
Task 2: complete (commits b8570e0..e383d4b, tests: bash -c 'cd backend && .venv/Scripts/python -m pytest -q' → 48 passed, 2 warnings in 0.79s)
Task 3: Ruling: packages for T4-T6 installed together with T3's — one install instead of three — cost if wrong: none
Task 3: Ruling: eur() written by hand instead of Intl — same output, no Hermes dependency — cost if wrong: none
Task 3: Ruling: 'now' reads 'μόλις τώρα'/'just now' rather than the web's 'this minute' — reads naturally — cost if wrong: one string
Task 3: complete (commits e383d4b..2ccb0f1, tests: bash -c 'cd mobile && npx tsc --noEmit && npx jest' → Ran all test suites.)
User request mid-T4: 6 logo candidates sent (scratchpad/logos: draw.py sheet.py page.py; A bag-H recommended, B bee, C slice, D arcade hm, E tag fish, F shelf H). Waiting for a letter; then replace icon.png/android-foreground.png/splash.png.
Task 4: Ruling: gcTime Infinity instead of 30 days — a 30-day timer overflows setTimeout and drops data at once; maxAge still limits what is saved — cost if wrong: none
Task 4: Ruling: session.ts is a small store, not a provider; listState.ts (T13) created here because optimistic changes need it — cost if wrong: file names only
Task 4: complete (commits 2ccb0f1..06b50f9, tests: bash -c 'cd mobile && npx tsc --noEmit && npx jest' → Ran all test suites.)
Logo: user chose A (Bag H). Done: icon, android foreground, splash, sign-in (uses icon.png), assets/logo.svg. T16 still: iOS dark/tinted variants. Web app icons unchanged (plan: no frontend edits) - tell the user.
Task 5: Ruling: SF/Material symbols via expo-symbols instead of lucide; masked-view removed, the top bar fades with a gradient — fewer packages, native icons — cost if wrong: swap one Icon file
Task 5: Ruling: web-preview.css moves the preview's tabs to the bottom; phones ignore it — cost if wrong: none
Task 5: Ruling: added app-start.test.tsx (signed-out start was stuck on /auth, fixed with redirectTo) — cost if wrong: none
Task 5: Ruling: preview-api.py uses its own test account preview@hypermarket.local — cost if wrong: none
Task 5: complete (commits 06b50f9..c2741f0, tests: bash -c 'cd mobile && npx tsc --noEmit && npx jest' → Ran all test suites.)
Task 6: Ruling: the maths lives in pose.ts, not coverflow.ts — on Windows/macOS './CoverFlow' and './coverflow' are the same import — cost if wrong: a rename
Task 6: Ruling: render-cards.mjs loads CardArt through frontend's Vite, not esbuild (no longer installed there) — cost if wrong: none
Task 6: note: preview checked swipe, flick, grab, both ends, side tap, one card, no cards; Reduce Motion covered by the maths test only, not seen on screen
Task 6: complete (commits c2741f0..b0e7bf7, tests: bash -c 'cd mobile && npx tsc --noEmit && npx jest' → Ran all test suites.)
Moved to a cloud session: work continues on branch native-app-n1rlnb (same commits as native-app).
Task 7: dry runs pass — expo export for ios and android, prebuild for both (iOS entitlements empty, hypermarket:// scheme present). 53 app and 48 server tests pass on Linux. Prebuild only rewrites the android/ios scripts in package.json, on the build server.
Task 7: steps 1-4 done (workflows, plugin, DEVICE-CHECKS.md, README). WAITING FOR THE USER: EXPO_PUBLIC_API_URL variable, server redeployed from native-app-n1rlnb, go-ahead for tags ios-0.1 and android-0.1. Task 8 starts only after the iPhone results.
Server: not deployed before; the user asked for a Portainer stack with Tailscale Funnel → docker-compose.tailscale.yml + README section. Tested with a dummy key: both containers start, survive single restarts, dev login off, no host ports. Not testable here: the real Funnel, the arm64 build. EXPO_PUBLIC_API_URL will be https://<TS_HOSTNAME>.<TAILNET>.
Moved: the app is developed on main of the public repository l12-krts/hypermarket; the server still runs from the private one.
Builds: iPhone on the macos-26-intel runner (no capacity for the other); started with workflow_dispatch, not tags.
First Android build: the user saw white screens (the screens of T10-T16 were still placeholders), icons off centre and no animations. Tasks 8-16 were then built together, straight from the prototype.
Tasks 8-16: Ruling: iPhone keeps the system tab bar and zoom, Android gets the prototype's own — native feel on each — cost if wrong: AppTabs.ios.tsx and canZoom
Tasks 8-16: Ruling: Android icons are drawn (SVG), because the symbol font sat off centre — cost if wrong: Icon.tsx
Tasks 8-16: Ruling: Android glass is a near-solid surface with a shadow, no blur — smooth on every phone — cost if wrong: Glass.tsx
Tasks 8-16: Ruling: the price chart shows the lowest price across shops, as in the prototype — cost if wrong: one component
Tasks 8-16: Ruling: full brightness is an overlay inside the wallet, not a page, so the barcode itself can travel — cost if wrong: none
Tasks 8-16: Ruling: entrance animations use shared values, not Reanimated's entering= — those misplaced rows in the preview — cost if wrong: Enter.tsx
Tasks 8-16: checked: 82 app tests, tsc, both exports, preview screenshots in light and dark (390 and 375 px) against the prototype.
Android check (emulator, build 2f44cd9..b455181): sign-in, Home, wallet, barcode, full brightness, alerts, watching, deals, points, flyers, list, optimizer, search with keyboard, product sheet and dark Home all work. Found: a quick swipe between cards snapped back (fixed), card art blank for a moment (now its colour).
Not seen on Android: camera, real brightness, haptics, background alerts, smoothness (the emulator has no graphics chip). Left for later: flyer covers can be blank for a moment while they grow; the server stack could move to the public repository.
