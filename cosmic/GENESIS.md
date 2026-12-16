# WreckSpace Universe · Genesis V85 Alpha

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

## V41

- Set Graphics to Mobile, High or Ultra in Pause. The renderer budgets 500, 1500 or 4000 impact fragments and adjusts resolution with frame time. A slower GPU can drop shadows and bloom.
- Drag defaults to Aim. Choose Look to orbit the camera with a finger or mouse while keeping the current course. Release to recenter. Steering has three sensitivity options. Pilot assist helps brake near rocks and leads nearby patrols on taps.
- Double tap the left or right edge of the stick or the corresponding arrow to dodge for 15 boost. A centered stick keeps autopilot engaged.
- Follow the convoy through four giant ring systems. Watch for whales, passing comets and meteor strikes. Shoot the exposed amber at impact sites. At a distress call, tap both pink patrols to recover shields and boost.
- Open /?slot=3 for an independent V41 flight. The default save and second slot remain available. Return using the same address to continue.
- Tests cover the campaign and the new assist, evasion, interception and meteor states. The mobile WebKit run uses an emulated viewport and advances long cruise legs on the simulation clock.

## Honeyfall update

- V40.6 adjusts surface shading for coloured bounce light, animated crystals, alloy highlights, corner shadows and storm light. Reduced motion suppresses camera recoil, pullback and the shock ring.
- V40.7 expands Honeycore from roughly 86 m across to 168 m. Approach through Honeyfall Pass, then follow the three seams. Water and lava are breakable voxel columns with animated surfaces and spray. They do not simulate fluid transport. Distant dense objects use coarser geometry for drawing. Physics and saves always use the original cells.
- V40.8 opens the fault in four waves over one second. Large separated bodies are persistent. The local collision solver samples six extreme points and transfers momentum between moving fragments. The smaller sparks and chips are temporary visual effects.
- V40.9 adds two moons, seven mining outposts, five wrecks with salvage, four cargo formations, five flocks and three ion storms. Release boost inside a storm to recharge up to 13 points per second. Shoot a wreck's gold strip to collect its cargo.
- Use /?slot=2 for an independent second save on the same origin. Return to / to continue the original save. Previously modified bodies keep their saved geometry. An already open installation may need all tabs and standalone windows closed before the new service worker takes over.

## Scope

One playable planet, a belt, the home station and six optional salvage sites. The direct guided loop takes around eleven minutes. An exploratory route depends on detours. The full galaxy, later building tiers and cross-device sync are outside this preview.

## V50 Alpha

Open /?slot=4 to start separately. The default save and slots 2 and 3 remain accessible. The ten visual regions share the same route from Haven to Honeycore. Fly through Prism Reef to mine the tilted crystals or follow the marked seams directly. Rays and whales react to nearby flight, boost and shots.

The ship uses beveled hull cells, moving engine and control surfaces and a separate canopy. The sky follows viewing direction. Higher quality settings use half-float targets when supported. A large fracture can briefly slow the action unless reduced motion is enabled. Detached rock can knock chips off nearby debris. The flight test captures the reef and fracture as well as the return to Haven.

## V51 Alpha

Open /?slot=5 for a separate save. Earlier saves keep their modified bodies. Use the pause menu to cycle graphics settings. Balanced is the touch default and High is the desktop default. Ultra and Desktop Ultra increase the pixel and debris budgets. Performance skips the shadow and postprocessing passes. Frame-time adaptation remains active.

Haven has a new customs tower and passing freighters. Prism Reef adds luminous shoals, uneven terraces, a domed observatory and smaller islands. The flight through Honeyfall Pass now leads to an eroded mineral seam. The five ringed bodies on the horizon are destructible scenery, not additional campaigns.

The ship and free-standing crystal clusters use beveled geometry. Other rock surfaces use perturbed normals. Two thrusters and up to four nearby crystal cores contribute local shading. The sun shafts sample the rendered image and the soft shadow pass filters a depth map. Light bounce, reflections and caustics are approximations. Use real device measurements when tuning the quality budgets.

## V52 Alpha

Use /?slot=6 to try the new terrain independently. The seed produces the same 64³ density field in a module worker or its synchronous fallback. Modified V51 bodies load their saved grids. The route remains Haven, the belt and Honeycore. Small gardens and optional cave caches flank the main approach.

The 32³ light volume tracks the ship and propagates three emissive channels into empty cells. This is a local approximation, not a path tracer. High and Ultra profiles also sample resolved depth for contact shadows. Cut corners are budgeted per full-resolution mineral chunk. Distance proxies merge exposed faces, leaving the collision lattice untouched. The main fault subdivides selected removed cubes into smaller physical fragments. Cosmetic dust has a separate particle budget.

In development, window.frameStats samples mean and peak frame times, geometry and texture counts, triangles and render scale every 90 active frames. These counts are not a byte measurement of GPU memory. The browser flight script accelerates long transits only. For a real-time mobile-sized launch and offline reload, pass the production URL with the desired slot to genesis-smoke.mjs.

## V53–V60 Alpha

Use /?slot=7 for an independent save. Earlier slots use their existing checkpoint and start with an empty survey ledger. Launch, tap the navigation arrow or press A, and choose a system. Jump arrives immediately. Fly there uses a corridor above Haven with a guided approach to the Honeycore arch. The chart rotates in 30 degree increments. Steer to take over, or use Free cruise or C to maintain thrust. Brake cancels cruise. The Missions panel retains the delivery route, optional signals and beacon placement.

- V53 changes the core lighting, ejecta and recoil of the two large fragments. Jump to Honeycore, select Mine Honeycore and hold fire at the three seams to expose the fault.
- V54 places ten ports in a shared 3D coordinate system. Eight outlying systems use large coarse voxel shells with smaller local terrain and ore bodies. This is a flight preview with detailed areas around the ports.
- V55 and V56 add local creatures, ships and five factions. First surveys pay 12 credits. Sell local ore, buy supplies or deliver three units of the requested import. Reputation improves local prices. Spend credits to build up to three towers at each outer outpost.
- V57 and V58 cycle twelve local phenomena every 105 seconds of simulation. Each has a visual pattern and a shared ring objective. Enter the ring for eight credits once per cycle. Some encounters also replenish supplies or change traffic. Nearby streams emit short-lived particles that react to terrain and boost.
- V59 and V60 save survey progress, reputation, port levels, beacons and mining changes in the current local slot. Remote deposits renew after ten active minutes. The original campaign veins have independent progression. There is no online synchronization or background simulation.

With the dev server running, node genesis-atlas.mjs checks the chart, Prism Reef mining, trading, settlement growth, reload, Honeycore and cruise. Set GENESIS_URL to test the deployed preview in a fresh browser context.

## V61–V65 Alpha · Crown Valley

Use /?slot=8 in landscape to start a fresh save above Honeycore. Existing slots keep their current location, cargo, bodies and mission progression. From any save open Navigation, select Honeycore and choose Descend to Crown Valley. Jump still targets the original fault mission. Descent places the pilot in orbit and follows a continuous route to the hive. The regular app launch and installed PWA still use the main save.

1. Let the ship approach the gold vein, or steer with the stick or arrows. Turn through vertical to loop. C or Free cruise holds thrust. Boost in open space to charge warp. S or reverse brakes. Q resumes guidance.
2. Hold fire at the seam. The chain propagates through eleven charges. Wait for the gold to reach your hold. Return & build jumps to Haven and deposits cargo.
3. Each district starts at four gold and costs three more per successive rank. Dry dock expands capacity. Drone works adds iron to storage and the smelter earns credits on stored gold every 30 seconds of active play. The other districts improve boost recharge, magnet range, sale values, shield recovery and fire rate. Towers have a visual height limit.
4. Revisit the valley. The colony renews a depleted vein once pollination completes, while the ship is clear of the seam and no gold is outstanding nearby. Damaged terrain and workers retain their edits. The colony runs locally with a timed recovery for returning pilots.

Crown Valley is a focused region on a layered voxel shell. The highest detail is concentrated around the valley. Surface lighting follows a stylized solar cycle. Detached pieces use bounded collision checks. There is no full planetary gravity or global fluid solver.

From cosmic, run node genesis-crown.mjs or IOS=1 node genesis-crown.mjs against the local dev server. GENESIS_URL may point to the deployed /?slot=8 link. The test uses a fresh browser context, flies the descent in real time, mines, builds two districts, reloads and takes manual control.

## V66–70 · Honeycore expedition

Open /?slot=9 to start in the orbital bay. The installed Universe app uses /?resume=1 to resume the last slot played in its own storage partition. The original campaign at / and the V65 flight at /?slot=8 keep separate saves.

- Open hangar, then steer manually or select Guide to hive. Hold fire on the seam to recover eleven gold. Steer to leave guidance. R parks, P opens the companion menu. High speed in dense air adds heat and limits thrust until the hull cools.
- Surface routes covers ten landmarks on one voxel planet. Scan highlights the closest unfinished site. Recover a cache by firing at the colored core or sending PIP within 85 m with a clear line of sight. Return to Haven from Surface routes to build with gold.
- Each discovery earns 4 CR. Each site grants its relic once. Six grades grant credits and permanent stacking effects. Recovering all ten grants 150 additional CR once. The four drone upgrades cost 12, 24, 36 and 48 CR. Assist adds nearby salvage collection, terrain warnings, shield repair and commanded extraction.
- Run node genesis-expedition.mjs with Vite on port 5187. Set IOS=1 for WebKit or GENESIS_URL to the deployed slot 10 link. This test uses a fresh browser context, follows real-time routes, fires at the seam, commands extraction, upgrades PIP, reloads the save and builds at Haven.

## V71–V75 · Honeycore Reborn

Open /?slot=10 to start a fresh expedition. The V70 slot at /?slot=9 keeps its cargo, edits, route and PIP rank. Saved voxel edits take priority over new terrain. An installed app follows the last slot played in the same storage partition.

- Crown Valley has eroded ledges, leaning crowns, crystal banks and a tapered, breakable seam. Sun direction drives the shadow pass near landmarks. Daylight, emissive plants, aurora, cube clouds, meteor showers, mineral light and blast highlights share the existing renderer. Mobile reduces the effects budget. Auto adapts resolution and shadow quality to frame times.
- Each local population runs in the active landmark. Workers forage and react to damage, butterflies scatter, crawlers and worms follow cliff faces, whales migrate, guardians close in and golems stir. These are local reactions, not a persistent offscreen population simulation.
- After securing a primary relic, open Surface routes and select Trace echo. Hold fire on the marked pink seam. The shell splits into editable fragments. PIP collects nearby drops with assist enabled. Each of the first nine echoes grants 30 CR and the last one grants 300 CR. Progress is visible in PIP and Surface routes. The echo is optional and returning to Haven remains available.
- Run npm test for checkpoint migration, PIP task arbitration, all ten buried cores and reward checks. With Vite running on 5187, run node genesis-expedition.mjs and IOS=1 node genesis-expedition.mjs to exercise the mobile layout, echo recovery, two primary sites, PIP rank, reload and Haven. Mobile browser emulation does not measure physical phone performance.

## V76–V79 · Honeycore Wilds

Use /?slot=11 for the new world. Existing V70 and V75 slots keep their old terrain scale. Concept art in ../docs/v79 is for art direction and is excluded from the game bundle.

- Open hangar and use Guide to hive or fly manually. Recover the seam, then visit Golden Forest and Crystal Caverns via Surface routes. The forest and cave have new voxel terrain, water shading, plant and crystal forms. HDR is capability dependent. The mobile preset retains the lower cost fallback.
- Open PIP → Wild signals to follow a clue. Two are visible initially. Resolving one reveals another. Fly close to other sites to discover them independently. Encounter types include mining, a colony power restoration, flying through structures, and a rune puzzle. The portal selects a previously unvisited system when available. Each site pays one relic and credits once.
- Orbit planet follows a polar circuit and returns to Crown Valley. Steering cancels guidance. A coarse global voxel shell underlies streamed 288 m terrain tiles in the northern region. Edited bodies are retained on save. The other hemisphere has lower detail. Population counts update every 30 seconds of game time. Individual animals run locally.
- With Vite on port 5187 run node genesis-honeycore.mjs or IOS=1 node genesis-honeycore.mjs. Set GENESIS_URL to the deployed slot 11 link to test production. The browser test visits Crown Valley, Sunken hive, Crystal Caverns and the meteor crater, reloads, upgrades PIP and builds at Haven. Run npm test for all ten encounters, state persistence and a full orbit.

## V80–V85 · Honeycore Reborn

Open [Golden Forest](https://wreckspace-universe.vercel.app/?slot=12) to use the 32 km world. Slot 11 keeps the smaller world and its own save. Installed apps resume the last slot launched on that device. Launch the new link once before closing the app.

- Fire at the amber core or tap Send PIP. After collection, use Surface routes to trace the echo. Steer to interrupt any route. Pause and choose Photo mode to hide the interface. Tap the image or press Escape to return.
- PIP → Explorer’s journal shows three nearby uncharted signals. Pick a route or fly within 120 m to detect a landmark. Stay within 79 m at 12 m/s or less for two seconds to log it. Each of 100 locations pays once. The nine landmark families share a survey interaction. The ten Wild signals puzzles remain separate.
- At 1, 5, 12, 25, 50 and 100 surveys the ship automatically gains longer recovery and scan range, extra cargo space, heat resistance, faster mining, warp speed and boost recovery respectively. The journal also displays PIP's local wildlife scans. Open Wildlife and drag a model or press the arrow keys.
- The 12 geographic sectors share streamed terrain on the northern cap. The south has a coarser destructible shell. The ten near-base routes have their own detailed sites. Wildlife variants use six base forms across those ten sites. Passing events run on the flight clock. Get within 42 m of an event center to collect boost and credits.
- Golden Forest stores edits as deleted cell keys against its deterministic seed. Preserve the seed and generation order when updating the generator or migrate slot 12. Local cuts check up to 2,048 cells per connected section and treat larger spans as rooted.
- Run npm test and npm run genesis. With Vite on 127.0.0.1 port 5187, run node genesis-forest.mjs and IOS=1 node genesis-forest.mjs. GENESIS_URL overrides the test address. Both tests use isolated storage, touch input and an 844 × 390 viewport. WebKit emulation does not measure physical iPhone GPU or thermal behavior.
