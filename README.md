# faf-game

This is a playable **prototype** for RTS Core's base game loader. It includes a local skirmish, a direct multiplayer lobby, a large AI exhibition, a training scenario and a set of compatibility tests. It does not yet provide full FAF gameplay, visual parity or mixed live play.

## Play

Run these commands in the parent directory of `faf-game` and `rts-core-engine`. Build the engine once using its [build instructions](https://github.com/ThomasMonkman/rts-core-engine/blob/4819e55981a804673e4b1050673a9809f5c5f2a7/README.md). Use Python 3.9 or newer. On a fresh clone, install NumPy in your Python environment and generate the artwork once. Choose a fresh output path for the package.

```sh
engine="$PWD/rts-core-engine/target/release/rts-core-engine"
python3 -B faf-game/tools/atlas.py
python3 -B faf-game/tools/geology.py
python3 -B faf-game/tools/build.py --package .build/play
"$engine" --game-type base --game-dir "$PWD/.build/play"
```

An existing built directory can be moved on its own. The engine loads `bin/SupComDataPath.lua` from that directory. To switch back, keep the same executable and profile and change only the value of `--game-dir`. The shipped runtime needs no Python, original installation, mod directory or development files.

- **Cinder Basin** is a two-player skirmish against an AI. Choose **Launch match**. Select your commander, build defenses and expand onto mass deposits. Select the ground plant to produce Couriers, Lancers, Kites, Rooks, Anvils and Cairns. Destroy the opposing commander to win. At 12 simulated minutes the game compares surviving commanders, then total remaining army health. Equal totals produce a draw.
- **Caldera** runs sixteen AI armies on a 4,096 by 4,096 map with eight east-west lanes. Players can also issue orders to their army. Each team starts with eight commanders. The same victory rules apply.
- **Copper Relay** is the training scenario. Order your courier toward the middle. The side closest to the center earns one point per second. The match lasts ten simulated minutes.

Click a unit or drag a selection rectangle. Right-click to move or attack. Scroll for strategic zoom. The bottom panel shows build or production choices for the first selected unit. Hold Shift to enqueue placements or add five factory items. Click a factory queue entry to increase its count or right-click to reduce it. Factory controls include repeat, pause and resume. A pennant marks the selected factory’s rally point. With a suitable builder selected, F places a ground plant and D places a generator. Press S to stop selected units and Esc to cancel placement. The top panel shows stored resources and net rates. **Commander** selects and centers on the command vehicle. **Leave** returns to the menu. The match result offers a return button.

The Kite is a fast radar scout. The Rook fires rapidly at close range. The Anvil has a heavier gun and pivots before accelerating. The Cairn fires a high arc round that separates into five fragments as it descends. It needs at least five units of range. Keep targets in sight using a forward scout.

The skirmish has a base Kiln roster and a local Nomads option. The additional external map identifiers include partial simulations and salvage entries. The four complete FAF factions, technology trees, original UI behavior, effects, environmental detail and service integration remain unfinished.

## Play with a friend

Both players need the same engine build and the same package. Use the generated runtime directory or the extracted ZIP on both sides. The source folder includes additional Lua files and gives a different network fingerprint. The local motion and Nomads variants each have their own fingerprints too.

From the opening menu, select **Multiplayer** and enter a callsign of up to 18 bytes. Pick a faction if available.

1. Choose **Host match**. On a LAN, share your local IP address and the UDP port shown in the host panel. The guest can enter an address such as `192.168.1.20:16010`. If the port is omitted the lobby uses 16010. When the engine provides an internet invitation code, the host can copy it with **Copy invitation code**.
2. The guest enters the address or code and chooses **Join match**. Confirm both callsigns and factions. The host starts in the west, the guest in the east.
3. The guest chooses **Ready**. A faction change requires the guest to ready up again. The host chooses **Start match**.
4. Play Cinder Basin with fog of war. After victory, defeat or a draw, choose **Return to lobby** to open the menu again.

The windowed test covers direct UDP on loopback. Internet invitations, a physical LAN, two actual human players, matchmaking and the FAF service remain unverified. This lobby currently supports one guest and a single map.

## Optional Nomads development package

This private test needs a separate, authorized Nomads checkout. Skip this section for the standalone game.

```sh
python3 -B faf-game/tools/nomads.py --source nomads --out .build/play-nomads
"$engine" --game-type base --game-dir "$PWD/.build/play-nomads"
```

The local [Nomads](https://github.com/FAForever/nomads) v115 builder checks revision `2fd7a874ae4556558d7844f259737a3b30d27c90`. It packages nine native definitions and 49 supplied asset files, including five animation clips and eight foundation textures. An adjacent provenance file records the commit and digests. The game needs no mod manager or download. Use the skirmish menu or `--faction 1=nomads --faction 2=kiln` on Cinder Basin.

The local roster includes the commander, engineer, tank, generator, extractor, storage, land factory, turret and orbital frigate. The frigate deploys with the commander and is excluded from the health tiebreaker.

- Build **Storage** and charge to 7,500 energy for **Overcharge**. Target within 22 units or turn **Auto** on. A hit deals up to 800 damage against structures and 400 against commanders.
- Choose **Orbital link** for 1,500 mass and 50,000 energy. The refit requires 1,400 work. Cancelling forfeits spent resources. The commander starts loading automatically. Each two-missile salvo costs 250 mass and 3,600 energy. **Reload** controls the next cycle.
- When **Strike** shows one salvo ready, designate a point within 200 units. **Heavy rack** costs 3,200 mass and 150,000 energy. It retains the loaded salvo. Each subsequent heavy reload costs 2,000 mass and 100,000 energy for eight missiles.
- The orbital frigate follows an upgraded commander. Its light launchers alternate banks. The heavy launcher empties one bank per strike. Missiles descend, cruise and steer towards individual ground targets. The blast also sends a pressure wave beyond the direct damage radius.
- The factory, generator and extractor repair themselves at 27, 5 and 4 HP per second after a 60-second cooldown. Further hits interrupt repairs and reset the timer.

The standalone package offers Kiln. Nomads assets are excluded from this repository. The external checkout contains third-party notices and no verified repository-wide redistribution grant. Keep this build separate pending rights review. Reinforcements, most units and abilities, orbital behavior, balance and multiplayer parity with the reference still need work.

## What compatibility means here

The main comparison uses the locally supplied base installation in `game`, running on the same engine revision as the candidate. The separate Nomads comparison uses the supplied v115 checkout with FAF 3841. Neither suite runs the retail Moho binary or a ranked service.

RTS Core revision `4819e559` includes a fingerprint of mounted game Lua and blueprint files in the peer build ID. [The stock handshake](https://github.com/ThomasMonkman/rts-core-engine/blob/4819e55981a804673e4b1050673a9809f5c5f2a7/src/net/core.rs#L1219) refuses unequal IDs before simulation begins. The [VFS implementation](https://github.com/ThomasMonkman/rts-core-engine/blob/4819e55981a804673e4b1050673a9809f5c5f2a7/src/engine/vfs/mod.rs#L556) describes which files count. An independently written code package gets a different ID. This release needs upstream support for explicit compatible implementations to enter the same live session. Independent simulation accuracy would still require verification.

The tests call the reference **A** and the candidate **B**. AA and BB run live controls. AB and BA attempts must produce explicit version refusals on this engine revision. The verifier treats these as correct measurements of an unresolved limitation. A successful control script never implies a successful mixed connection. The aggregate report intentionally returns a nonzero exit status while failures remain.

For each live session, compare the entire recorded command sequence, both peers' local checksums at every expected simulation tick and the gameplay assertions. Play the same recording on both datasets when supported. Compare runs with the same applied orders and timing. Different sessions can apply orders at different ticks. Network checksum totals may trail the final simulation tick because turns are still in flight. Playback tests and raw traces are essential for distinguishing admission failures from actual state divergence.

## Reproduce the tests

Commands use fresh output directories. The reference is a local installation. Map tests expose individual original maps through temporary vaults, never through the runtime package. Only run trusted local replays and scripts.

```sh
python3 -B -m unittest discover -s faf-game/tests
python3 -B faf-game/tools/package_check.py .build/play --reference game
python3 -B faf-game/tools/verify.py --engine "$engine" --reference game --out .build/control
python3 -B faf-game/tools/commander.py --engine "$engine" --reference game --out .build/movement
python3 -B faf-game/tools/ground.py --engine "$engine" --reference game --out .build/vehicles
python3 -B faf-game/tools/check_maps.py --engine "$engine" --reference game --ticks 1200 --jobs 4 --seed 47 --out .build/ai
python3 -B faf-game/tools/arena.py --engine "$engine" --package .build/play-nomads --mixed --out .build/exhibition
"$engine" --game-type base --game-dir "$PWD/.build/play-nomads" --replay "$PWD/.build/exhibition/host.rtsreplay"
```

### Using the installed game to diagnose differences

Start with the [unit comparison](tools/unit_rules.py) to find missing IDs and field differences. Use the [motion and weapon comparison](tools/reference_motion.py) to isolate geometry from firing logic. The full suite runs both.

```sh
python3 -B faf-game/tools/unit_rules.py --engine "$engine" --reference game --out .build/unit-rules
python3 -B faf-game/tools/reference_motion.py --engine "$engine" --reference game --out .build/reference-check
```

Open `.build/unit-rules/index.html` locally. Search for `uel0001 Physics` to compare the commander's movement settings. Choose **Both values present** to prioritize different declared numbers. The menu also lists missing and additional IDs. Use `differences.csv` for a spreadsheet or `report.json` for automation.

The engine loads both catalogs and exposes 36 unit fields and 31 fields per weapon through its Lua API. A dash means the value was absent. A question mark means an unsupported type. Weapon slots are compared in order. Defaults and scripts may implement the same behavior, so verify differences in a simulation. The command returns 1 when it finds differences.

The motion script reads the installed `gamedata/units.scd` in place. It follows blueprint fields to the muzzle, pitch and yaw joints, checks the parent chain in each SCM file and selects six tracks by name from each of two SCA walk clips. It reads individual scalar fields without executing the blueprint in Python. The engine still runs the original game normally on the reference side. The report records the inputs and their digests.

1. **Standalone** runs the regular Kiln data. This is the result that counts toward independence.
2. **Rest** binds the installed weapon joints to our generated vehicles and commander in a temporary test package. Inspect the 650 firing ticks, the recorded projectile poses and the duration of the two radar and vision markers.
3. **Motion** keeps the standalone models and drives the Forge and Rook mechanisms with the installed walking cycles. The Forge's first walk uses elapsed time. Movement controls the rate after the first stop. Both Rook gun drives share the traverse ring. The test records muzzle positions, chassis positions, health, projectile poses and per-tick checksums in both directions of travel.

The [vehicle generator](tools/mount.py) uses measured mechanical offsets and orientations from the supplied installation. A coarse anchor and a trim anchor preserve the low bits of the traverse pivot in single precision. Each barrel is built between its elevation hinge and its actual launch socket. Only the mechanical coefficients live in the builder. The visible geometry, materials and driving code are original. This is a source-informed implementation.

The installed commander changes layers at a water depth of 0.95. Its low ballistic arc affects the terrain test when looking for a target. An intercepted projectile and a piece of wreckage can both change the simulation on the tick they enter water. Check the installed weapon and projectile definitions separately. For example, the scout and Rook rounds end at the surface and the tank penetrator continues through it.

The runner removes both temporary controls. Its successful exit covers the diagnostic comparisons. Inspect `trials.standalone` and the separate ground and commander results for differences in the independent game.

### Local movement and replay development

To play with the supplied motion tracks, use a fresh folder outside either input tree.

```sh
python3 -B faf-game/tools/motion_replays.py --reference game --build-local .build/walk-test
"$engine" --game-type base --game-dir "$PWD/.build/walk-test"
```

This optional build contains tracks from the installation. Keep it local. The adjacent provenance file lists the inputs and file digests. The normal builder and the standalone ZIP stay separate. The movement build also has a distinct network fingerprint.

The full verification command below includes [movement replay checks](tools/motion_replays.py). To run them separately, use the same engine and supply a fresh destination for each stage under a common parent.

```sh
run=.build/movement-review
python3 -B faf-game/tools/reference_motion.py --engine "$engine" --reference game --out "$run/reference-check"
python3 -B faf-game/tools/skirmish.py --engine "$engine" --reference game --out "$run/skirmish"
python3 -B faf-game/tools/skirmish.py --engine "$engine" --reference game --woodland --out "$run/woodland"
python3 -B faf-game/tools/motion_replays.py --engine "$engine" --reference game --run "$run"
```

The two skirmish commands return 1 when the standalone playbacks differ. Continue to the last command if both produced complete reports. It checks the two peers' orders, compares all three playback traces, verifies the standalone meshes in the local variant and writes `motion-replays/report.json`. The `B` column measures the standalone package. The `motion` column measures the local variant under `motion-replays/local-only`. Both compare with the supplied installation. The scenario overrides, original maps, recordings and instrumented runs belong outside the distributable package.

### Windowed multiplayer check

The [lobby driver](tools/lobby.py) opens two windows on one machine with separate profiles, starts on the multiplayer screen and uses the actual edit boxes and button handlers. It sends build and movement orders, changes both factory queues and waits for a normal result and return to the menu. The Nomads run also checks that a host faction switch clears the guest’s ready status. The scripts require the engine’s UI test options. Playing manually does not.

Run after the full suite below, or substitute a fresh output directory and your own built package. The movie step needs ffmpeg and ffprobe.

```sh
python3 -B faf-game/tools/lobby.py --engine "$engine" --package .build/verification/runtime --out .build/verification/window-kiln
python3 -B faf-game/tools/lobby_film.py .build/verification/window-kiln
python3 -B faf-game/tools/lobby.py --engine "$engine" --package .build/verification/nomads --out .build/verification/window-nomads
python3 -B faf-game/tools/lobby_film.py .build/verification/window-nomads
python3 -B faf-game/tools/report.py .build/verification
```

Each `lobby.json` reports the last observed network counters, both players’ applied orders, the result, the number of sampled outcomes, the number of matching replay ticks, and file digests. Windowed network statistics are periodic. Each recording is replayed headlessly for per-tick comparison. The clip is a silent accelerated host view with one sample per simulated second and stills of the menu, production queue and result. These tests automate both seats. They do not establish human play or admission of an independent client to an original match.

### Simulation checks

The ground tests run four movement lanes, two opposite factory queue orders with a rally point, and four separate attacks on stationary generators. They check every tick and compare unit identity, progress, health and coordinates. Projectile motion can differ even when impacts agree. The commander probes also record the heading, pitch and three-dimensional muzzle position during stationary and moving fire.

The negative control changes one recorded destination. It must produce a different checksum within two ticks. Additional tests reject truncated or duplicated tick streams, incorrect gameplay results, missing orders, wrong army composition and fabricated match outcomes. Caldera tests require both peers to issue an actual factory order, sixteen distinct starts, production on each base, unit losses, health and commander counts through the final tick, and two successful playback runs.

For the full local matrix provide matching unmodified native macOS, Intel macOS and Linux ARM64 builds. This setup uses Rosetta for Intel, Docker for Linux, and ffmpeg with ffprobe for the optional windowed comparison. The isolated Linux boot has a read-only root, no network and no mounted reference. Cross-platform games use a UDP bridge over Docker standard streams. All peers run locally.

```sh
printf 'FROM rust:slim-bookworm\nRUN apt-get update -qq && apt-get install -y --no-install-recommends libasound2 python3\n' | docker build -t faf-game-check -
python3 -B faf-game/tools/prove.py \
    --engine "$engine" \
    --intel-engine rts-core-engine/target/x86_64-apple-darwin/release/rts-core-engine \
    --linux-engine .build/linux/target/release/rts-core-engine \
    --nomads nomads --reference game --film --out .build/verification
python3 -B faf-game/tools/report.py .build/verification
```

Supply `--regression PATH` to include a previously recorded Copper Relay game. The runner writes `faf-game.zip` and a separate private `faf-game-nomads-dev.zip`. It checks every entry and boots each extracted archive on macOS and isolated Linux. It keeps stdout, logs, package manifests, reports, replays and optional captures in its output directory. Read `index.md` even when the result is nonzero. The stock report includes the first mismatching tick in failed scenarios, the distinction between applied and sent orders, and any discrepancy introduced by instrumentation. The camera comparison uses the same scene and verifies the actual focus, zoom, heading and pitch in each sampled frame. Open `vehicles/index.html` for four additional pairs of firing-lane images. Select a vehicle to compare the two captures. Each pair uses the same game tick, camera focus, heading, pitch and zoom.

Use the completed verification directory to record the Arm host Caldera replay. The first command records 19 seconds of first contact and a still from tick 1,600. The second command renders the match through the result screen and produces a silent accelerated video. The frame sequence begins when the engine starts the camera script. The report checks all 72 battle summaries and both player orders against the host. Each capture needs its own window and output directory.

```sh
python3 -B faf-game/tools/clash.py --run .build/verification --engine "$engine"
python3 -B faf-game/tools/exhibition.py --run .build/verification --engine "$engine"
python3 -B faf-game/tools/report.py .build/verification
```

### Nomads reference test

The optional reference suite uses the same [FAF 3841 archive](https://github.com/FAForever/fa/archive/refs/tags/3841.zip) and SHA-256 as the stock engine's [test loader](https://github.com/ThomasMonkman/rts-core-engine/blob/4819e55981a804673e4b1050673a9809f5c5f2a7/src/test_data.rs). Supply it as `--fa-archive PATH` to the full runner, or run this check separately.

```sh
python3 -B faf-game/tools/nomads_check.py --engine "$engine" --reference game \
    --archive .build/faf3841.zip --source nomads --package .build/play-nomads \
    --out .build/nomads-comparison
```

The runner configures the reference in a temporary directory and runs each case twice on both sides. Eleven 300-tick trials cover an empty map, eight ground units in isolation, a squad including the frigate, and a weapon inventory probe. Five firing trials cover normal fire, early and late overcharge orders, insufficient energy and a timing boundary. The [orbital scenario](tests/nomads_strike.lua) records economy, upgrade progress, ammunition and target health through two salvos in 6,200 ticks. It runs with seeds 17, 1, 2, 3, 4, 47, 181, 847 and 1001. Each variant uses identical orders. The audit checks the seed in each process log and verifies that the resulting traces differ across seeds. The 8,400-tick version fires a second light salvo before fitting the heavy rack. A [repair trial](tests/nomads_repair.lua) tracks three structures on a slope for 1,800 ticks through two hits and full recovery. The report lists known reference warnings, including LaunchTacMissile notices. New Lua errors and unexpected warnings fail the test. Admission is checked in both directions.

Three additional runs change foundation size, missile guidance and repair speed in separate temporary copies. Each must cause a checksum difference. Read `controls.json` for the parameter changes and first divergent ticks. The nominal comparisons always use the unaltered package.

The full runner with `--film` and `--fa-archive` also creates `orbital/salvo.mp4`. To add the clip to an existing full run with a successful offline orbital trial and no previous orbital capture, use the following command.

```sh
python3 -B faf-game/tools/orbital_film.py --run "$run" --engine "$engine" \
    --reference game --source nomads --archive .build/faf3841.zip
```

Open `orbital/index.html` locally to step through the 130 frame pairs, jump between impacts and inspect the health readings and corresponding headless checksums. The left window runs the reference and the right runs the private package. The [camera script](tests/nomads_camera.lua) slows playback before the heavy launch. The encoder requires all 130 frame pairs, matching camera telemetry and the same observations as the verified headless run through tick 6,040. The windows run separate simulations. The footage cannot establish live admission or multiplayer synchronization.

With `--fa-archive`, the full runner repeats all 27 candidate trials on macOS x86_64 under Rosetta and in a network-isolated Linux ARM64 container. It compares each trace and each set of observations with both native ARM macOS baselines. To add these checks to an existing full run with `nomads-check/report.json` and no platform results, run

```sh
python3 -B faf-game/tools/nomads_platforms.py --run "$run" \
    --intel-engine rts-core-engine/target/x86_64-apple-darwin/release/rts-core-engine \
    --linux-engine .build/linux/target/release/rts-core-engine
```

The [network strike test](tools/barrage.py) uses the local development package on both peers. It automates two seats on Caldera with the simulation AI active. It verifies eight orders, both 7,200-tick live traces, both replays, the paid upgrade, reload events and identical dumps showing two missiles in flight. The stock engine [holds one outgoing turn](https://github.com/ThomasMonkman/rts-core-engine/blob/4819e55981a804673e4b1050673a9809f5c5f2a7/src/net/lockstep.rs#L476) on each one-tick delay reduction. The test checks the full transition history and requires sent plus held turns to equal the simulation length. The full suite runs both host directions.

```sh
python3 -B faf-game/tools/barrage.py --engine "$engine" --other-engine rts-core-engine/target/x86_64-apple-darwin/release/rts-core-engine --package .build/play-nomads --out .build/salvo
```

## Distribution boundary

The [builder](tools/build.py) uses an explicit source allowlist. The relief, terrain layers, lake maps and height samples are generated locally in `art/`. Bake them with NumPy using [atlas.py](tools/atlas.py) and [geology.py](tools/geology.py), then run the builder. The standard package build uses the Python standard library. The base package contains locally written Lua, generated maps, generated meshes and materials, strategic icons and synthesized sounds. No reference game or Nomads checkout is read during that build. The standalone scan compares package files and archive entries byte for byte against the local installation. It cannot establish legal independence or ownership of functional identifiers, data or other material. The GPLv3 license in this repository applies to the project source. It grants no rights to external games, mods or files read by local comparison tools. This is source-informed development. No audited clean-room process is claimed.

Keep the reference data, private development package, engine binaries, test vaults, comparison footage and logs outside the standalone archive. The engine and any third-party contributions have separate licensing considerations.
