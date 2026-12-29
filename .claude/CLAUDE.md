# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# Asteroids

A two-player, one-device split-screen Asteroids-style arcade game (Expo/React Native, Skia-rendered), with competitive and cooperative modes. Part of the `@rific`/`@tastic`/InfiniteToken app ecosystem — depends on `@rific/auto-paper`, `@rific/feedback-press`, `@rific/focus-chain`, `@rific/gestures`, `@rific/splash-gate`, `@rific/toaster`, `@rific/updater`, plus `@tastic/achievements`, `@tastic/core`, `@tastic/edge-guard`, `@tastic/hud`, `@tastic/physics`, `@tastic/profile`, `@tastic/split-screen`, `@tastic/sprites`. `src/components/SpaceBackground.tsx` reuses HexFleet's own space-background component/approach.

**Expo has changed.** Read the exact versioned docs for this app's installed SDK before writing any code — don't rely on general Expo knowledge.

## Commands

```bash
npm run lint          # expo lint .
npm run fix            # expo lint . --fix
npm test               # Jest
npm run test:watch     # Jest --watchAll
npm run typecheck      # tsc
npm run verify         # lint + test + typecheck
npm run doctor          # expo install --fix && expo-doctor
npm start              # Expo dev server
npm run client          # Expo dev server (dev client build)
```

Always run `npm run lint` before finishing any task. This is an app (`"private": true`, no publish scripts) — `verify` doesn't include a build step.

**Builds and OTA updates:** the `build` and `update` scripts are plain `eas build` and `eas update`, with profiles in `eas.json` (`development`, `preview`, `production`). Pass the profile through, e.g. `npm run build -- --profile preview` or `npm run update -- --branch production --environment production --message "..."`. Nothing in them runs `verify`, so run `npm run verify` first. They used to be `@rific/updater`'s `rific-updater-build`/`rific-updater-update` bins, which @rific/updater 0.7.0 removed; the package stays for its OTA update hook.

## Tooling

- `eslint.config.cjs` — `@infinitetoken/eslint-config/expo`, no local override.
- `tsconfig.json` — `extends: "@infinitetoken/tsconfig/expo"`, keeps only the path-valued local bits (`paths`, `include`).
- `jest.config.cjs` — `@infinitetoken/jest-config/expo`, `maxWorkers` capped at `'50%'` (same fix as LightCycles' own `jest.config.cjs` — this machine's default worker count reliably triggers "A worker process has failed to exit gracefully" under contention from other concurrent dev sessions; `--detectOpenHandles` finds no real leak).

**`@tastic/core` was briefly yalc-linked (`file:.yalc/@tastic/core`) — resolved 2026-09-11.** The bug, confirmed live in other fleet apps (HexFleet, Ember-Vein): `useWindowDimensions()` could report a wrong size on the very first render through Expo Router's web output, and nothing forced a correction unless an unrelated browser resize happened to fire afterward — which leaves a `useWindowDimensions()`-sized Skia canvas rendering blank. `src/app/index.tsx`'s title-screen `SpaceBackground` and `src/app/game.tsx`'s `GameBoard` (both `const { width, height } = useSettledWindowDimensions()`) now use `@tastic/core`'s drop-in replacement hook instead of the raw `useWindowDimensions()` they used before — see that package's own CLAUDE.md, "The web canvas-sizing race this package exists to fix," for the full root-cause writeup. This app was patched proactively, same as BoxHockey: it hadn't shown the blank-canvas symptom in the fleet-wide QA pass that triggered this fix, but it used the exact same vulnerable `useWindowDimensions()`-for-canvas-sizing pattern the confirmed-broken apps did — a timing race, not a deterministic per-app difference, so "hasn't shown it" isn't the same as "isn't affected." Now on the real published `@tastic/core@0.4.0` (a minor bump — the new hooks are additive, no breaking changes); the `.yalc/` link is gone.

## Architecture

```
src/
  app/          - expo-router routes: index (title/mode select), game
  components/   - GameBoard (Skia canvas), ShipControls, SpaceBackground, Starfield
  constants/    - game tuning values
  engine/       - pure game logic: asteroids, collisions, ships, tick, wrap, initial state
  hooks/        - useAsteroidsGameState
```

## Deferred (flagged, not forgotten)

Lobby, achievements wiring, and profile selection are deferred past the initial vertical slice — see project history for what's built vs. planned.

## Skia host pair (2026-10-17)

`GameBoard`, `SpaceBackground` load through the fleet's host pair, the one way to load Skia (React-Native-Hud's CLAUDE.md, "One way to load Skia"): `GameBoardHost.tsx` renders `GameBoard` directly, so native draws on the first frame, and `GameBoardHost.web.tsx` is a module-scope `lazy(() => loadSkiaWeb().then(() => import('./GameBoard')))` inside a `Suspense`, so Skia is only evaluated once CanvasKit has loaded. The host files are carbon copies of BoxHockey's, Pong's and AirHockey's `BoardHost` pair with the name swapped. `loadSkiaWeb` comes from `@tastic/hud/skia` (never the bare `@tastic/hud`, so the host files match across the fleet) and fetches `public/canvaskit.wasm` from `<baseUrl>/canvaskit.wasm`. This replaced `SkiaGate` (`@tastic/hud/skia-gate`), which hud 0.24.0 removed. Import the host, never the Skia component itself, everywhere else; a test that imports a native host imports Skia, which throws under Jest, so mock the host. Grepping a web bundle for `canvaskit` proves nothing: check a Skia screen in a browser. /game still mounts only one host (GameBoard draws the starfield inside its own Canvas), as before.

## Expo SDK 58 (2026-12-29)

Moved from SDK 57 for the fix below (safe-area-context 5.7 can't measure the dots), with every dependency on the latest the SDK and ESLint's plugins allow, as in the rest of the fleet (React Native 0.88.2, React 19.3, Reanimated 4.7.1, gesture-handler 3.3, Skia 2.14, `@tastic/hud` 0.54) and Jest 30 with `@react-native/jest-preset`. `plugins/withSceneDelegate.js` is gone, as SDK 58's template does its job. It needs a new native build.

## iPad window buttons (2026-12-29)

In an iPad window (iPadOS 26 and later) the app starts under the system's own close, minimize and full screen dots, which cover the top left corner and take its taps. The plain safe area leaves them out; `useSafeAreaInsets({ cornerAdaptation: 'vertical' })` includes them, on Expo SDK 58's safe-area-context (5.11) only. `src/components/WindowSafeArea.tsx`, just inside `SafeAreaProvider`, moves the safe area's top below them for every screen, the packages' included. It moves only for a difference of 24 points or more, since a full screen app is asked for about 9 for its rounded corners. **So place anything at the top by `useSafeAreaInsets`, never by a fixed number.** The measurements are in HexFleet's notes, where this came from.

- Player 2's controls (`ShipControls`) and the score line (`game.tsx`) sat at fixed heights, with the rotate button right under the dots. Both now start from the safe area, so they also clear the status bar.
- **Checked** on the iPad simulator, full screen and in a window, by running this app's JavaScript in another Tastic game's Release build, and on the web. Not run as a native build of its own.
