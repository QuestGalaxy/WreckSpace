# Cosmic Arcade

[Play WreckSpace](https://wreckspace-arcade.vercel.app/) in landscape orientation. Progress, ship selection and settings are saved in the current browser for this site. No account is required.

## First flight

- **Classic** — Hold Fire on the gold seam until you have eight cubes. Choose **Build → Return & unload → Construct** to restore the refinery. The lightning bolt pulls distant cubes. You can also fly the original route to Sunset Port.
- **Story** — Break the asteroid, take out the pirate and follow the highlighted control to activate the signal. Choose a run upgrade at each of the first two gates, then select a boss power at the third. Rescue the stranded pilot for an extra shield.
- **Routes** — Choose Free Flight to explore the galaxy, [practice Honeycore Adventure](https://wreckspace-arcade.vercel.app/#adventure) or [fight Honey Titan](https://wreckspace-arcade.vercel.app/#titan). Practice leaves your campaign and wallet untouched.
- **Hangar** — Compare ships and take a test flight before choosing one. Open **Upgrades** to refit an owned ship and see the five best Story scores on this device.

Steer with the left stick. In Classic and Story, tap the weapon name to cycle through seven weapons or pause and choose **Weapon**. On a keyboard, use V to cycle or 1–7 to switch directly. Try Heavy Cube against armor, Thunder Cube against groups and Frost Cube for a three-hit shatter. When **BOOST NOW** appears, tap the double arrow to dodge and prime a critical hit for 2.5 seconds.

Pause to adjust music, effects, motion and handedness. On iPhone, open the live game in Safari and use Share → Add to Home Screen. Launch from the new icon.

## Adventure

Use the route switch on the chapter screen to add convoy rings, pirate formations and a crystal tunnel to any mission. Chapter two starts in Adventure on a new profile. Steer through the rings or use Auto Route, hold Fire to protect the convoy, then tap the lightning bolt for each crate. In the regular flight sections, fly close to the small cyan markers on the flanking asteroids to earn 35 credits on a first clear.

In Adventure, consecutive successes raise the base award from 25 to 100 points within each leg. A miss resets the multiplier and retries the same target. Auto Route takes the blue lane. Fly manually through a narrow gold ring for 100 extra points, or center a normal ring for 50. Heavy Cube and Nova Bomb bypass the captain’s armor. In the tunnel, wait until a crate turns gold before tapping the bolt for a 50-point bonus. Finishing the convoy grants one boss shield, or two at 2,000 Adventure points. Story checkpoints preserve the score and current streak.

Each ship has three upgrade levels for engine, cannon, armor and reactor. Each level costs 250, 500 or 750 credits. Refit levels stay on that ship. Run upgrades stack through the chapter and survive checkpoint reloads. The first Story victory each UTC day adds 180 credits. All scores and progress are local to the current browser profile.

## Flight deck · V36–39

Pause and open **Flight deck** to change Classic controls, remap keys, adjust the HUD, graphics, field of view, touch layout and four audio channels. Frame rate is in the pause menu. The simulator steps at 60 Hz regardless of the display rate.

- **Arcade** keeps forward cruise. Click to capture the mouse where supported, hold the left button to fire and the right button for precision. Use Escape to release the pointer or pause. Steer with the arrow keys. Tap ↑ to hop or hold it to pitch up. Hold Space to fire. Use Q/E to evade, W to boost, A to collect, S to scan and D to cycle weapons. T changes cruise speed. Switch camera with C, toggle instruments with H and capture a clean PNG with P. Tap or press a key to leave the photo.
- **Advanced** adds W for thrust, S for braking, A/D for strafe, Q/E for roll and Space/Left Ctrl for climb/descent. **Legacy** retains the earlier E magnet and Q/R evade shortcuts.
- **Standard gamepads** use the triggers for fire and aim, bumpers for weapons and the D-pad for menu navigation. The bottom face button boosts and the left one attracts cargo. Select the vibration option for supported controllers.
- **Command deck** opens with B. M opens the galaxy, Tab opens loot. On large screens, drag to orbit and pinch or scroll to zoom. Pan with two fingers or Shift and drag. Double-click to reset. Select a planet label to preview the route. Steering or firing cancels approach. Drag gear to a matching slot or choose Equip. A lock protects a spare against manual and automatic recycling. Bulk recycling defaults to common spares.
- **Tablets** can open the command deck in portrait. Rotate to landscape for flight. Tilt steering requires motion sensor access per session.

Run `node desktop39.mjs` against a production preview at `http://localhost:4174/` or set `URL` to the target build. The test uses Chrome, a simulated standard controller and a touch-enabled WebKit viewport.

## Development

Run these commands from this directory with Node.js 24 and npm.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies |
| `npm run dev` | Start Vite |
| `npm run check` | Type-check the game |
| `npm test` | Run the simulation and regression tests |
| `npm run build` | Generate the static game, route entry points and offline cache in `dist/` |
| `npm run phone` | Reinstall dependencies, build and print a QR code for a phone on the same Wi-Fi network |

The LAN preview uses HTTP. Test installation and offline play on HTTPS or localhost. For a local production preview, run `npm run build` followed by `npx vite preview --port 4174 --strictPort`.

For the WebKit checks, leave the preview running and open a second terminal in this directory.

```sh
npx playwright install webkit
node iphone17.mjs
node flight22.mjs
node patrol23.mjs
FAST=5 PASS=story node course15.mjs
ADVENTURE=1 FAST=5 COUNT=1 PASS=adventure node course15.mjs
ADVENTURE=1 PRECISION=1 FAST=5 COUNT=1 PASS=bonus node course15.mjs
URL=http://localhost:4174/ node signal17.mjs
```

The scripts exercise mobile layouts and digital audio output in WebKit. Check hardware audio, thermal behavior and touch response on a physical device before releasing. Chrome-based checks require Google Chrome. Generated screenshots and recordings stay in `artifacts/`.

## Project layout

- `src/main.ts` connects rendering, game state, menus and input.
- `src/game.ts`, `src/course.ts` and `src/story.ts` handle flight, objectives and boss encounters.
- `src/vox.ts`, `src/render.ts` and `src/effects.ts` build and render the voxel world.
- `src/audio.ts` schedules music and effects with Web Audio.
- `pwa.mjs` creates the service worker after the Vite build.

## License

WreckSpace uses the [ISC license](../LICENSE). Three.js is distributed under its [MIT license](THREE-LICENSE.txt). Orbitron and Russo One retain their [SIL Open Font License notices](public/fonts.txt).


## Classic · Haven and the five galaxies

Use **Base** in flight to see stored materials and your next construction project. Returning converts the current hold into credits and building materials. Direct core bonuses go into storage as soon as the seam breaks. The fourth project deploys Pip, your first collector. Choose **Fleet** to change escorts, and **Ship** for parts and mirrored wing blocks after building the research lab.

Open **Galaxy** to change systems without unloading. Break a core in five different systems of the same galaxy to face its guardian. The warp gate opens Ember Reach. Defeat the Forge Serpent and Mirror Queen in turn to reach Glass Ocean and Event Horizon. Rebuild the Cosmic Ark to reach Starfall. Red sectors have hostile encounters. Find lost cargo in **Journal** and break the marked wreck. Progress and cargo stay in this browser. A reload starts a new flight from Cloudfall.

### Equipment and the Cosmic Ark

The first core fits a drill automatically. **Base → Loot** lets you compare equipment, swap one of four slots, recycle spares and spend shards on tuning. Your inventory protects equipped parts and holds 24 items. Use **Ship** to choose camera and graphics settings. The throttle cycles through Cruise, Fast and Hold. A boost still works while holding position.

Visit **Cosmic Ark** to check construction progress. Discover ancient technology at wrecks and vaults in different systems. Rescue engineers and collect legendary cores. The fifth phase requires Haven level 10 and all four original guardian trophies. Starfall has nine systems and a fifth guardian. A completed Ark lets you unload cargo in flight.

**City** expands four districts with gold. **Journal → Alliances & events** shows faction standing, allied bonuses and event history. Events are optional and local to your current flight. If you leave the system, your cargo and earned items travel with you.

### Reproduce the mobile checks

Run `npm test` and `npm run build` from `cosmic`. Serve the build with `npx vite preview --port 4174 --strictPort`. With Playwright browsers installed, run `node universe30.mjs` and `WK=1 node universe30.mjs` in another terminal. Use `DEEP=1 node universe30.mjs` for the extended guardian, shipyard and escort checks. That test seeds resources and five surveys in its isolated browser after the normal first flight.

Run `node boost35.mjs` to capture Phantom before and during boost. Run `node odyssey35.mjs` for a fresh Classic save, equipment and persistence. Set `WK=1` to run the latter in WebKit. The optional `DEEP=1` scenario seeds a separate late-game browser save after completing the fresh flight and tests all five Ark construction phases.
