# Cosmic Arcade

[Play WreckSpace](https://wreckspace-arcade.vercel.app/) in landscape orientation. Progress, ship selection and settings are saved in the current browser for this site. No account is required.

## First flight

- **Classic** — Hold Fire to mine, pull distant cubes with the lightning bolt, then line up with the runway at Sunset Port to sell your cargo.
- **Story** — Break the asteroid, take out the pirate and follow the highlighted control to activate the signal. Choose a run upgrade at each of the first two gates, then select a boss power at the third. Rescue the stranded pilot for an extra shield.
- **Routes** — Choose Free Flight to explore the galaxy, [practice Honeycore Adventure](https://wreckspace-arcade.vercel.app/#adventure) or [fight Honey Titan](https://wreckspace-arcade.vercel.app/#titan). Practice leaves your campaign and wallet untouched.
- **Hangar** — Compare ships and take a test flight before choosing one. Open **Upgrades** to refit an owned ship and see the five best Story scores on this device.

Steer with the left stick. In Classic and Story, tap the weapon name to cycle through seven weapons or pause and choose **Weapon**. On a keyboard, use V to cycle or 1–7 to switch directly. Try Heavy Cube against armor, Thunder Cube against groups and Frost Cube for a three-hit shatter. When **BOOST NOW** appears, tap the double arrow to dodge and prime a critical hit for 2.5 seconds.

Pause to adjust music, effects, motion and handedness. On iPhone, open the live game in Safari and use Share → Add to Home Screen. Launch from the new icon.

## Adventure

Use the route switch on the chapter screen to add convoy rings, pirate formations and a crystal tunnel to any mission. Chapter two starts in Adventure on a new profile. Steer through the rings or use Auto Route, hold Fire to protect the convoy, then tap the lightning bolt for each crate. In the regular flight sections, fly close to the small cyan markers on the flanking asteroids to earn 35 credits on a first clear.

In Adventure, consecutive successes raise the base award from 25 to 100 points within each leg. A miss resets the multiplier and retries the same target. Auto Route takes the blue lane. Fly manually through a narrow gold ring for 100 extra points, or center a normal ring for 50. Heavy Cube and Nova Bomb bypass the captain’s armor. In the tunnel, wait until a crate turns gold before tapping the bolt for a 50-point bonus. Finishing the convoy grants one boss shield, or two at 2,000 Adventure points. Story checkpoints preserve the score and current streak.

Each ship has three upgrade levels for engine, cannon, armor and reactor. Each level costs 250, 500 or 750 credits. Refit levels stay on that ship. Run upgrades stack through the chapter and survive checkpoint reloads. The first Story victory each UTC day adds 180 credits. All scores and progress are local to the current browser profile.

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
