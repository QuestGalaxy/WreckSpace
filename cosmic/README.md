# Cosmic Arcade

[Play WreckSpace](https://wreckspace-arcade.vercel.app/) in landscape orientation. Progress, ship selection and settings are saved in the current browser for this site. No account is required.

## First flight

- **Classic** — Hold Fire to mine, pull distant cubes with the lightning bolt, then line up with the runway at Sunset Port to sell your cargo.
- **Story** — Break the asteroid, take out the pirate and follow the highlighted control to activate the signal. Clear three gates, choose a power and fight the boss. Rescue the stranded pilot for an extra shield.
- **Routes** — Choose Free Flight to explore the galaxy or practice the Honey Titan encounter.
- **Hangar** — Compare ships and take a test flight before choosing one.

Steer with the left stick. Tap the weapon name to switch between rapid and heavy cubes. Six points trigger a critical hit. Rapid cubes contribute one point and heavy cubes contribute two. When **BOOST NOW** appears, tap the double arrow to dodge and prime a critical hit for 2.5 seconds.

Pause to adjust music, effects, motion and handedness. On iPhone, open the live game in Safari and use Share → Add to Home Screen. Launch from the new icon.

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
