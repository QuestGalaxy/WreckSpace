# WreckSpace Universe · Genesis V40.5

The Universe preview has a dedicated entry page, build output, origin and save key. The existing Arcade build still starts at index.html. Run the following from cosmic/.

- npm ci installs the locked dependencies.
- npm run dev -- --host 127.0.0.1 --port 5187 starts Vite. Open http://127.0.0.1:5187/genesis.html.
- npm test covers the legacy simulation and Genesis.
- npm run genesis type-checks and writes the standalone PWA to artifacts/v40/dist. Serve that directory as the domain root.
- With the dev server running, node genesis-flight.mjs plays both deliveries through Cargo I. IOS=1 node genesis-flight.mjs uses mobile-sized WebKit. These scripts advance long trips with the development simulation hook. Production excludes the hook.
- GENESIS_URL=https://wreckspace-universe.vercel.app/ node genesis-smoke.mjs runs the first delivery in real time using Chrome touch input, then reopens the cached app offline. The script uses a fresh Playwright context.

## Flight

Follow the initial course through Haven. Hold the crosshair or Space at each marked seam. Unload at Haven, build Power, Refinery and Radar, then launch for Honeycore. Mine Sunlip, Amber Vault and Wax Arch. The final vein releases the planetary fault. Return to install the Hangar and Cargo I. Navigation also offers six optional signal sites, each with three recoverable records. Tap the bright locks to fire directly.

- Arrows or left thumb steer and accelerate. Drag to aim without thrust.
- E moves forward, S reverses, W boosts. Q toggles autopilot, A opens navigation and D activates the lower command. F1 opens controls. Esc pauses.
- Progress lives in localStorage under wreckspace.universe.genesis.v1. A checkpoint bundles cargo, bank, ship, world edits, detached bodies and uncollected loot. A separate browser or PWA storage partition can have a separate save.
- Pause and use Rescue if stranded. Rescue keeps cargo during this introductory campaign.

## Scope

One playable planet, a belt, the home station and six optional salvage sites. The direct guided loop takes around eleven minutes. An exploratory route depends on detours. The full galaxy, later building tiers and cross-device sync are outside this preview.
