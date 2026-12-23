# faf-game

An independent game data project for [scfa-re](https://github.com/Draiget/scfa-re).
[Delta Duel](#delta-duel) combines resource extraction, factory production
and a fight to the first commander loss on a 256 × 256 map.
Basin supports a 1v1 commander duel and a 2v2 sudden-death match with
one AI teammate on each side. Front adds an 8v8 formation with seven
AI allies per side. [March](#duel-a-native-ai-commander) lets you assault
a native AI base in 1v1, 2v2 or [8v8](#assault-an-ai-base-on-march-front). Quarry supports an economic race between two teams
of eight with zero, one or two human players. [Play against native AI](#play-quarry-against-native-ai)
or [watch two teams of native bots](#watch-a-live-8v8-ai-game)
compete on March Front, First Blood or Quarry. Movement, construction, economy, vision
and combat run in the engine. The 3D browser client displays its per-army
observations. The tested factions are UEF and Aeon. Full standard matches,
combat with the original walking animations, unrestricted AI play and
other factions remain open.

![Independent commanders exchanging fire in the 3D client](docs/basin-duel.png)

## Choose a pairing

The first letter is the ICE offerer and the second is the answerer.

| Role | Data loaded |
| --- | --- |
| `i` | This project alone, including commander, engineer, scout and tank rigs |
| `r` | Local reference archives, the shared map and the headless prefetch hook |
| `d` | Same as `r` plus four locally mounted commander files |

Use **`ii`** to play without the original installation. For Quarry,
**`ir`** and **`ri`** support complete economic matches with the
original geometry on the reference seat, including the scout and tank fights
described below. They also support [a siege on Basin](#siege-on-basin)
against a stationary UEF or Aeon commander with the reference files intact.
For a moving commander duel with the installed models, choose
[March](#march) or [Delta Duel](#delta-duel) on both peers. Each map supplies a shared foot
animation. [Rally](#rally-deployment) uses the original animations on the
reference seat with a deployment phase. Finish moving before combat in
Rally. The older `id` and `di` Duel profiles mount four shared rig files.
**A moving duel on plain Basin with `ir` or `ri` still desynchronizes**
when only one side uses the original walking animation.

## Play locally

Both players need the same revision of this project and a private build
of [scfa-re](https://github.com/Draiget/scfa-re). The commands below target
macOS arm64 with Apple Clang, CMake, Ninja, Git, Python 3.9+, Node with npm
and a WebGL 2 browser. Check the engine's own build instructions and license
before building. See [engine changes](interop/README.md) for what the
private peer changes. This repository ships no engine executable.

From an empty working directory, create sibling checkouts. If you already
have a live headless build at this revision, skip the engine build.

```sh
git clone https://github.com/dlin2028/faf-game.git
git clone https://github.com/Draiget/scfa-re.git
cd scfa-re
git checkout --detach 3b137b2cb3253e84542a7d537c760cb0808627fb
git submodule update --init --recursive
cmake --preset macos-clang-arm64-release -DSCFA_HEADLESS_LIVE=ON
cmake --build --preset macos-clang-arm64-release --target headless
cd ../faf-game
```

Inside `faf-game`, install the browser dependencies and generate the
private peer. Run the build step again after changing game revisions.

```sh
npm ci
python3 tools/build_peer.py
python3 tools/play.py --pair ii
```

This starts two local processes without the original installation. Each tab
has its own army's engine observations. Click a unit or structure to select
it. Tab cycles between completed mobile units and land factories. Space
returns to the commander. Drag or use WASD to pan and scroll to zoom. Escape
cancels targeting or clears the selection.

| Order | Control | Cost |
| --- | --- | --- |
| Move | Right-click the ground or minimap, or press M then left-click | Free |
| Attack-move | Select the commander or a tank, press G or Engage and choose a point | Free |
| Patrol | Press L, choose a point, then Shift-click additional points. Escape exits targeting | Free |
| Stop and clear the queue | Select a mobile unit and press X | Free |
| Build a pump in Quarry | Select a builder and click a deposit, or use P and the minimap | 36 mass, 360 energy |
| Build a Dynamo generator | Select a commander or engineer, press B and click a site | 75 mass, 750 energy |
| Build a Foundry land factory | Select a commander or engineer, press F and click a site | 240 mass, 2,100 energy |
| Produce a Fitter engineer | Select a completed Foundry and press E | 52 mass, 260 energy |
| Produce a Kite scout | Select a completed Foundry and press K | UEF 12 mass, 80 energy. Aeon 8 mass, 40 energy |
| Produce a Lance light tank | Select a completed Foundry and press T | UEF 56 mass, 266 energy. Aeon 52 mass, 260 energy |

New movement and placement orders replace the current queue. Hold **Shift**
to append an order. Production orders from a Foundry always append.
When no order is being placed, **Shift-drag** a rectangle to select
completed mobile units. **Shift-click** toggles one member. **H** selects
all your finished Lances, including those outside the camera view.

Press **Ctrl + 1** through **Ctrl + 9** to save a group. Press its number
or click the group button on the right to recall it. Double-tap the
number to center the camera. Saving an empty selection clears that
group. New units do not inherit the group of a destroyed unit.

A group can Move, Patrol or Stop. Engage requires a group of tanks and
commanders only. Select a single builder to place structures. Each member
receives a separate native order. Movement destinations are spaced two
cells apart in rows of up to eight facing the direction of travel.
The dashed line shows the first selected unit's requested waypoints.
The engine controls the route around obstacles and the exact stopping point.

The HUD shows the selected unit's health, resource totals, net production
per second and work progress. Trees and stones are decorative. The two
commanders use the same original model with different team colors.

Commanders fire automatically within 22 map units. On Basin
and Front, the first team to lose a commander loses the game. Simultaneous team losses draw. A delayed reactor
blast can kill the winning commander after the decision. This is a custom
map rule. The colored trails show confirmed damage between visible combatants.
The engine calculates projectile flight, impacts, regeneration and deaths.
Select a promoted Lance or Kite to see its [veteran rank](#vehicle-veterancy).
The client shows the result after both sides agree.
The default limit is 6,000 ticks at 100 ms per tick. The local web server
closes when the processes exit. The launcher audits both recordings after
the last tick. A detected native desync disables input.

For an automated browser run, install Chrome and the Playwright video
encoder. The test captures six PNGs and a WebM under the printed run
directory. It builds a generator with each commander, checks for increased
production, moves both commanders and checks the native verdict. Replace `ii` with `ri` for a mixed test.

```sh
npx playwright-core install ffmpeg
node tests/play_browser.mjs ii
python3 tools/review.py RUN_DIRECTORY
```

For a movement test with the original rigs, run
`node tests/play_browser.mjs ir tactics` or `node tests/play_browser.mjs ri tactics`.
The test interrupts a queued move, checks both legs of a repeating patrol
and sends both commanders home with attack-move. Each direction passed
606 ticks and twelve network commands. For a complete firefight using
shared rigs, run `node tests/duel_browser.mjs id engage`. The recorded
browser game ended at tick 1,473 with a UEF victory. Run
`python3 tools/review.py RUN_DIRECTORY` on each capture to check playback.

## Play against a computer pilot

```sh
python3 tools/play.py --pair ii --bot 2
python3 tools/play.py --pair ii --bot 1 --style builder
python3 tools/play.py --pair id --bot 2
python3 tools/play.py --pair di --bot both --style builder
python3 tools/play.py --pair ir --march --bot 2 --style armor
```

Choose the pilot's seat with `--bot 1` or `--bot 2`. The other seat opens
in the browser. Use `--bot both` to watch through the first army's sensors.
Spectator controls are read-only. A human can move, build, scout and
fight as in a two-human Duel. The `charge` pilot advances immediately
after deployment. The `builder` pilot first constructs a Dynamo if it
has enough resources. Both close on an observed commander, hold their
firing position, and search if the enemy slips away.

These are independent network players. Each uses only the public starting
positions and observations from its own seat. Their commands travel through
the same engine and UDP link as player input. They do not reproduce any
of the installed AI personalities. The four-army and sixteen-army tests below use a separate
planner inside the simulation.

```sh
python3 tests/pilot_matches.py
node tests/duel_browser.mjs id bot
```

The first command tests charge and builder pilots on `ii`, `rr`, `di` and `id`.
It checks a natural finish, all gameplay ticks, the winning side and
damage to the two generators in the builder cases. The second drives one
browser against a computer opponent and saves the recording locally.
`tools/review.py` reconstructs the pilots' decisions from each peer's
replay and compares the units, actions and destinations to the decoded
network orders. Timing on the wire can vary across separate matches.

### Armor pilots

On the two-player layout, the armor pilot places a Foundry, waits for the
finished structure and checks the cost of each light tank against current
resources. It queues two Lances and gives each an attack-move order toward
the rival base when it rolls out. The commander then advances, pursues
visible enemies and searches the last known location if it loses contact.

```sh
python3 tests/pilot_matches.py --march --style armor
python3 tests/pilot_matches.py --march --style armor --pair ri --seed 311 --swap
python3 tests/pilot_matches.py --march --style armor --pair ir --seed 311 --swap
node tests/duel_browser.mjs ir march bot armor
```

With both network seats automated at seed 127, all four pairings agreed
for 2,126 ticks with 13 commands. The test requires all four tanks to
advance, take damage and die before the commander blast. It checks the
producer and product for each factory order and reproduces the decisions
from the two recorded perspectives. In the reversed seed 311 games, UEF
won from the east in 2,137 ticks in both mixed directions. The browser
test gives the first seat a move order and checks that the computer rival
produces tanks and hits the player before its commander becomes visible.
The recorded browser run finished in 2,083 ticks.

## Delta Duel

Build a base and defeat the other commander. Each player has four nearby
deposits. You can move engineers to the other clusters or attack the
enemy economy directly. Both peers use the March foot cycle. The
reference seat keeps its installed models and simulation scripts.
Choose a local game, a network pilot in seat two or a pair of pilots.

```sh
python3 tools/play.py --delta
python3 tools/play.py --delta --bot 2
python3 tools/play.py --delta --pair ir --bot both
```

For two players on a trusted LAN, start the first command on the
independent machine. On the other machine, replace `INVITATION` with
the printed invitation and point `--reference` to the local installation.

```sh
python3 tools/lan.py --host 192.168.1.5 --pair ir --delta
python3 tools/lan.py --join INVITATION --pair ir --delta --reference /path/to/game
```

Use `ri` on both machines for a reference host. In that case pass
`--reference` on the host. Use `ii` to play without either machine
loading the original files.

1. Select your commander with **Space**. Press **P** and click a green
   deposit. Wait for the active pump count to rise, then claim a second.
2. Use **B** to place a Dynamo and **F** for a Foundry. Keep the exit
   on the south side clear. Two pumps and a Dynamo raise income to
   5 mass and 40 energy per second before upkeep.
3. When the Foundry opens, press **Tab** to select it. Each press of
   **T** adds one Lance to production. Use **E** for a Fitter or
   **K** for a Kite.
4. Use **H** to select all your Lances. Press **G** and click toward
   the opposing base to engage along the route. **Space** returns to
   the commander. A right click orders the selected units to move.

![A Delta base under attack with working pumps and a tank reserve](docs/delta.png)

[Watch the independent client build and counterattack](docs/delta.mp4)
in a browser-driven match against a Delta pilot. The browser regression
checks both the interface and the recorded orders, then replays the
two captures. The independent match lasted 2,785 ticks. The mixed runs
lasted 2,791 ticks for `ir` and 2,785 for `ri`.

The first commander lost decides the game, even if the delayed blast
destroys the winner too. There is no pump quota. The Delta pilot uses
only its own observations and the public starting positions. It builds
two pumps, a generator, a factory and six tanks before committing its
commander. The pilot occupies a network seat. In-engine bot play on
the 16-army Delta layout has a [separate opening test](#mixed-ai-openings-on-basin-and-delta).

```sh
python3 tests/delta_duel.py
python3 tests/delta_duel.py --pair ir --seed 311 --swap
python3 tests/delta_duel.py --pair ri --seed 311 --swap
python3 tests/lan_match.py --delta
python3 tests/demolition.py
python3 tests/demolition.py --swap --seed 311
node tests/delta_browser.mjs ir
node tests/delta_browser.mjs ri
```

The two pilots exchanged 39 commands at seed 127. Both recordings
reproduced all 3,301 ticks for each of `rr`, `ii`, `ir` and `ri`. With
factions reversed at seed 311 the mixed games ran for 3,283 ticks.
The UEF side won in both configurations. The separate launcher test
uses both HTTP control endpoints to send 34 commands, including a
six-tank advance by each player. Input timing can vary between runs.
Within each match the peers must agree on every command, tick and result.

The demolition test sends the defending commander away and destroys the
entire UEF base. The test checks that both pumps, the Dynamo and Foundry
vanish and that income returns to the commander alone before it returns
for the final fight. All four pairings passed 3,573 ticks. Reversing
the factions at seed 311 exercises the Aeon pump's aim points and
damage effects. All four pairings passed 3,576 ticks with an Aeon base
loss. The separate launcher test derives the winner from the earliest
commander death in each run and checks the exact result against both
receipts. Other build orders and fights on Delta remain experimental.

## March

[Watch a full raid](docs/march.mp4) recorded with two independent seats.
The first player builds a factory, dispatches a scout and engages the
other commander. Both replays reproduced all 2,246 ticks.

![The two commanders exchange fire across the valley](docs/march.png)

Use `--march` to fight while moving. March uses the Basin landscape and
sudden-death rule. March Front adds seven AI allies per side. The custom
map assigns independent foot animations to both commanders and the UEF
Skipper on both machines.
The upper body remains available to the engine's gun and construction
controllers. Each side loads its own skeletons, weapons and AI. March
keeps normal firing states from the start. It changes which walk cycle
the reference seat plays, so these results apply to the custom map.

To play a friend on a trusted LAN, replace the example address with
the host's LAN address. Use the same pair order on both computers.
See [LAN setup](#separate-players-on-a-trusted-lan) for network details.

```sh
# Independent host
python3 tools/lan.py --host 192.168.1.5 --pair ir --march
# Guest with a local installation
python3 tools/lan.py --join INVITATION --pair ir --march --reference /path/to/game
```

Swap to `ri` on both machines for a reference host. Add `--allies adaptive`
on both to play 2v2 or `--front` for 8v8. To try March on one computer,
run one of these commands. The first opens two player tabs, the second
gives seat two to a computer pilot and the third automates both seats.

```sh
python3 tools/play.py --pair ii --march
python3 tools/play.py --pair ri --march --bot 2 --front
python3 tools/play.py --pair ir --march --bot both
```

For two human players with Easy allies, add `--allies easy --seed 841`
to both March commands. Add `--front` on both sides for seven allies
per player. In the tested opening both players send their commanders
toward the center at (60.5, 64.5) and (68.5, 64.5). On Front, wait
until the clock reads 00:03 before sending the orders.

```sh
python3 tests/lan_match.py --march --allies easy
python3 tests/lan_match.py --march --front --allies easy
node tests/duel_browser.mjs ir march teams easy
node tests/duel_browser.mjs ri march front easy
```

The launcher tests ran on loopback in all four pairings. Each recording
includes a real movement order from each player. In the 2v2 games,
each computer finished three engineers and its scouts took damage.
In the 8v8 games all fourteen computers finished three engineers, both
sides started air factories and support crews reclaimed mass. All 16
views agreed for 1,328 ticks. The 2v2 runs lasted 1,398 to 1,403 ticks
depending on the opening orders. Other routes and delays remain unverified.

The direct duel regression requires both commanders to take damage
during movement. UEF won in all four pairings at seed 127. Both recordings
reproduced all 1,458 ticks. The mixed raid exercises a Foundry, scout
production, radar, mobile combat and commander attack-move on each seat.
The first scout loss and the final commander loss agreed over 2,245 ticks.

Four more duels check how the commanders fight after changing orders.
They build generators under fire and resume shooting, circle one another,
retreat out of sight and return, or break off an attack-move and re-engage.
The regression checks the commands, damage, regeneration, visibility and
the final result from each seat. All sixteen games across the four pairings
ended in a UEF victory at seed 127. Match lengths ranged from 1,497 to
1,894 ticks because the live orders can arrive on different ticks between
runs. Both peers and their replays must agree on every tick within a run.

```sh
for pair in ii rr ri ir; do
    python3 tools/duel.py --march --pair "$pair"
    python3 tests/maneuvers.py --pair "$pair"
done
for pair in ir ri; do
    python3 tests/raid.py --march --pair "$pair"
    python3 tests/lan_match.py --march --allies adaptive --pair "$pair"
    python3 tools/duel.py --march --allies rush --seed 311 --factions 2 1 --pair "$pair"
    python3 tests/pilot_matches.py --march --pair "$pair"
    python3 tests/pilot_matches.py --march --front --pair "$pair"
    python3 tests/pilot_matches.py --march --front --pair "$pair" --swap --seed 311
done
node tests/duel_browser.mjs ir march raid
node tests/duel_browser.mjs ri march bot front
```

The two-launcher checks use loopback and each replay includes both native
allies. The reversed 2v2 games ended in a UEF victory from seat two.
March Front with Rush allies runs fourteen native bots and two network
pilots. The pilots issue their own orders from visible observations.
At seed 127 with the UEF pilot in seat one, both mixed directions agreed
on all 1,328 ticks from all sixteen perspectives. UEF also won the reversed
game at seed 311. Both mixed directions completed the charge and builder
strategies in 1v1, lasting 1,473 and 1,643 ticks respectively.
These checks cover the specified openings. Later AI decisions and other
player choices can still diverge.

### Duel a native AI commander

On March, `--opponent` gives the second army to the engine AI.
The browser controls army one. Only that seat can send commands.
The second network peer participates in the checksum exchange and both
peers simulate the opponent locally. The default `ii` pairing runs
without an original installation.

```sh
python3 tools/play.py --march --opponent rush
python3 tools/play.py --pair ir --march --opponent adaptive --seed 91
python3 tools/play.py --pair ri --march --opponent easy --seed 841
python3 tools/play.py --pair ir --march --opponent rush --factions 2 1 --seed 311
```

To try the tested opening, select the commander. Around three seconds in,
right-click the strategic map just west of the opposing start, near
(92.5, 64.5). The opposing commander builds two generators and starts a
factory. Closing the distance interrupts its opening. The attacking
commander automatically switches fire from the factory to the enemy
commander. Watch the incoming fire, abandoned build sites and the final
blast. In this opening the AI repeatedly tries to resume work while
under fire and loses the duel.

![Independent commander attacking a Rush base](docs/native-duel.png)

[Watch the independent 1v1 from deployment to victory](docs/native-duel.mp4).
The opposing factory is unfinished. Enemy observations lack construction
progress, so the 3D client shows its full exterior.

```sh
python3 tests/native_duel.py
for pair in ir ri; do
    for seed in 91 311 841; do
        python3 tests/native_duel.py --pair "$pair" --seed "$seed"
    done
    node tests/duel_browser.mjs "$pair" march native
done
```

The first command checks Rush on seed 127 in `ii`, `rr`, `ir` and `ri`.
The other three seeds use the setups above. Both captures must reproduce
every live tick and both players' views, including the timing of the
single move, the first commander loss and the surviving structures.
The defenders' generators end on 99 HP for Aeon and 100 HP for UEF.
The exact decision tick depends on when the move arrives.

### Fight alongside a native teammate

Add `--allies` on March for a 2v2. You still control the first army.
The opponent and both supporting armies run their own AI on each peer.
Use the same attack as above, then pan south to see your ally's factory.

```sh
python3 tools/play.py --march --opponent rush --allies rush
python3 tools/play.py --pair ir --march --opponent adaptive --allies adaptive --seed 91
python3 tools/play.py --pair ri --march --opponent rush --allies adaptive
python3 tools/play.py --pair ir --march --opponent easy --allies easy --seed 841
```

Both supporting armies build factories and deploy engineers. An allied
scout fires on an enemy engineer while the opponent tries to rebuild.
The match ends when one team loses a commander. To check the four army
views, single external order, AI production, scout fire and final blast,
run the following tests.

```sh
python3 tests/native_duel.py --teams
python3 tests/native_duel.py --teams --seed 841
for pair in ir ri; do
    python3 tests/native_duel.py --teams --pair "$pair" --seed 91
    node tests/duel_browser.mjs "$pair" march native teams
    node tests/duel_browser.mjs "$pair" march native teams easy
done
```

The command-line tests use Rush on seed 127, Easy on 841 and Adaptive
on 91. In the Easy test all four pairings agreed through 1,623 ticks.
The Aeon commander died at tick 1,621. Two enemy generators survived
the blast with 99 and 83 health. The browser tests cover a Rush opponent
with Adaptive teammates and a second game with three Easy computers.

![An Easy teammate with a factory, three engineers and six generators](docs/easy-ally.png)

These are early assaults with UEF on the left and Aeon on the right.
Other routes, team compositions and longer games can reach production
or defense decisions that still diverge.

### Assault an AI base on March Front

Start with one human, seven allied computers and eight opponents. This
version of Front uses the shared March walk cycle. Each peer runs all
fifteen AI armies locally. The second network source sends checksums
and no player orders. The default pairing needs no reference installation.

```sh
python3 tools/play.py --march --front --opponent rush
python3 tools/play.py --pair ir --march --front --opponent rush
python3 tools/play.py --pair ri --march --front --opponent adaptive --allies adaptive --seed 91
python3 tools/play.py --pair ir --march --front --opponent easy --allies easy --seed 841
```

The tested assaults use UEF versus Aeon with Rush on seed 127,
Adaptive on seed 91 or Easy on seed 841. At 00:03, right-click just
east of the minimap center (65.5, 64.5). Your commander moves into
range and fires automatically.
Against Rush or Adaptive, watch for an enemy engineer building a Sentry
near your starting point. Allied engineers salvage wrecks while factories
start scouts and tanks. Easy sends scouts and starts air factories.
The first commander loss ends the game.

```sh
python3 tests/native_duel.py --front
python3 tests/native_duel.py --front --seed 91
python3 tests/native_duel.py --front --seed 841
node tests/duel_browser.mjs ir march native front
node tests/duel_browser.mjs ri march native front
node tests/duel_browser.mjs ir march native front easy
node tests/duel_browser.mjs ri march native front easy
```

The network test checks the human order, all sixteen army views in
both recordings, support production, mass recovery and the reactor
blast. All four pairings reached the same UEF victory in each case.

| AI for all 15 computers | Seed | Decision tick | Ticks checked |
| --- | --- | --- | --- |
| Rush | 127 | 1,373 | 1,375 |
| Adaptive | 91 | 1,363 | 1,365 |
| Easy | 841 | 1,813 | 1,815 |

The Adaptive match includes a replacement engineer claiming a new site
after a forward party dies. In the Easy match a scout disrupts a
commander's build queue, an engineer retries a destroyed air factory
and the final reactor blast destroys a generator with 24 health left.

### Inside the Rush base

For a second approach on seed 127, right-click (78.5, 64.5) at 00:03.
The commander walks between the base entrance and the generators.
Both teams start air factories. Engineers clear contested sites and
the commanders reassess factory locations as structures fall. The
opposing commander dies at tick 1,369. Its reactor destroys the last
216 HP generator and leaves the attacking commander with 9,500 HP.
The game declares UEF the winner at tick 1,370.

[Watch the independent 8v8 match](docs/breach.mp4) or run the tests below.
All four pairings agreed across 1,372 ticks and sixteen perspectives.

![UEF commander firing past two generators inside the Aeon base](docs/breach.png)

```sh
python3 tests/native_duel.py --front --breach
node tests/duel_browser.mjs ir march native front breach
node tests/duel_browser.mjs ri march native front breach
```

#### Varying the attack time

Waiting changes which generation sites survive, where the support
engineers work and when the first commander falls. The table follows
the same move to (78.5, 64.5) on March Front, Rush seed 127. The test
waits for the specified beat on both peers before sending the order.
The next column comes from the native order log. A busy machine may
deliver the order on a later beat.

| Test delay | Order issued | UEF victory | Ticks checked | Enemy generator HP before the blast |
| --- | --- | --- | --- | --- |
| 56 | 62 | 1,375 | 1,377 | None left |
| 59 | 65 | 1,374 | 1,376 | None left |
| 65 | 71 | 1,379 | 1,381 | 156 |
| 93 | 99 | 1,418 | 1,420 | 140 |
| 110 | 116 | 1,435 | 1,437 | None left |
| 113 | 119 | 1,429 | 1,431 | 15.8 |
| 117 | 123 | 1,434 | 1,436 | None left |
| 119 | 125 | 1,444 | 1,446 | 80 and 39.4 |
| 139 | 145 | 1,464 | 1,466 | 192 and 125.7 |
| 141 | 147 | 1,459 | 1,461 | 65.2 |

```sh
python3 tests/native_duel.py --front --breach --delay 56
python3 tests/native_duel.py --front --breach --delay 59
python3 tests/native_duel.py --front --breach --delay 65
python3 tests/native_duel.py --front --breach --delay 93
python3 tests/native_duel.py --front --breach --delay 110
python3 tests/native_duel.py --front --breach --delay 113
python3 tests/native_duel.py --front --breach --delay 117
python3 tests/native_duel.py --front --breach --delay 119
python3 tests/native_duel.py --front --breach --delay 139
python3 tests/native_duel.py --front --breach --delay 141
node tests/duel_browser.mjs ir march native front breach late
node tests/duel_browser.mjs ri march native front breach late
node tests/duel_browser.mjs ir march native front breach stagger
node tests/duel_browser.mjs ri march native front breach stagger
```

With the attack issued on beat 65 the opponent tries to build a factory
before completing its first generator. The attack on beat 116 opens an
outpost site near the opposing start. Support armies survey it and
issue construction orders before the match ends.

Moving on beat 119 or 120 leaves a single damaged Aeon generator.
On beat 123 the UEF starts a radar station before the blast. The
construction rig for that station affects the checksum. A single beat
also changes how the Aeon commander handles an interrupted repair.
The factory is still alive when the commander checks it after a beat
125 attack. With a beat 126 attack it has already been destroyed and
the commander waits for the next queue check.

The mixed matches on beats 119, 123 and 125 used one player order and
fifteen native AI armies. Both host directions agreed on every tick
and all sixteen replay views. In each match one source closed a tick
early in the recording. The audit checked the final checksum against
the overlapping peer logs. The staggered browser tests issued the same
move on beat 122 in both directions. UEF won on tick 1,434.

#### What happens to an interrupted build

A construction check stays with its builder across changes of platoon.
It first wakes after four ticks and, while the builder is busy, checks
again every 29 ticks. A failed build retries the same site. An idle
check can advance past an obstructed site. A platoon formed and
disbanded on the same tick postpones reassignment by nine ticks.

With the order on beat 71, the Aeon commander tries to reclaim the
attacker on tick 227. The check started on tick 224 wakes on tick 228
and advances to a blocked factory site. The next check starts on tick
229 and moves on to a generator at tick 233. The factory never gets a
foundation. In the beat 62 game an older check wakes at tick 1,351 and
clears the weapon target of a supporting commander. These timings
originally caused desyncs on ticks 228 and 1,351. All four pairings
passed both routes and the beat 145 route.

The additional games below use one player order, fifteen native Rush
bots and both network seats. The original order time matters. The test
checks the recorded issue beat, both recordings, every army view and
the tick of the opposing commander's death. With `rr` it also replays
both recordings using the independent data on the stock engine.

| Seed | Western player | Order beat | Destination | Victory tick |
| --- | --- | --- | --- | --- |
| 157 | UEF | 71 | 78.5, 64.5 | 1,379 |
| 293 | UEF | 145 | 78.5, 64.5 | 1,464 |
| 571 | Aeon | 121 | 77.5, 64.5 | 1,550 |
| 571 | Aeon | 123 | 77.5, 64.5 | 1,545 |
| 333 | UEF | 84 | 72.5, 64.5 | 1,406 |

```sh
python3 tests/reassignment.py --pair ir
python3 tests/reassignment.py --pair ri
python3 tests/reassignment.py --pair rr --seed 571
python3 tests/reassignment.py --pair ii --seed 571
node tests/duel_browser.mjs ri march native front reverse
python3 tools/play.py --pair ii --march --front --opponent rush --seed 571 --factions 2 1
```

In the last command, right-click near (77.5, 64.5) about 11 seconds
into the match. The [independent gameplay recording](docs/reassignment.mp4)
shows the move on beat 122 and Aeon winning on tick 1,545.

![Aeon commander approaching two generators defended by a UEF commander](docs/reassignment.png)

### Recheck a reference match after changing the independent game

Save the run directory printed by a completed `rr` match on a shared
map. Pass one or more of these directories to the offline checker.

```sh
python3 tests/native_duel.py --pair rr --front --breach --delay 113
python3 tools/compare_replay.py RUN_DIRECTORY
```

The checker audits the recorded network commands, checksums and results.
It then runs both recordings through the unmodified headless engine with
the current independent installation. It checks each catalog against its
own pinned opening checksum and compares every subsequent tick, including
the final game-over packet. It reports the first different tick and exits
with an error if any run fails. Keep local recordings private. This check
does not establish a new network connection.

The checker passed on reference orders issued on every beat from 119
through 126, and on beats 151 and 153. Other timings still diverge.
Orders on beats 62, 71 and 145 first differed at ticks 1,351, 228 and 354
respectively. The radar project covers initial construction. [Sentry
combat](#contested-outposts-on-march-front) has separate coverage.
One alternate route triggered a Lua error in a reference-only match.

## Rally deployment

Rally uses Basin terrain, start positions and sudden death. The shared
map script sets the engine's native Hold Fire state on all commanders
at the start. At tick 350 it restores Return Fire. The clock in the UI
shows the remaining deployment time. Production, economy and sensors
continue throughout. Reference players use the original commander files.

```sh
python3 tools/play.py --pair ir --rally
python3 tools/play.py --pair ri --rally --bot 2 --allies adaptive
python3 tools/play.py --pair ii --rally --bot both
```

Send the west commander to (60.5, 64.5) and the east commander to
(68.5, 64.5) at the start. Give them time to stop before the countdown
expires. Use `--rally` on both LAN launchers for the same rules. This
option covers the deployed engagement. Engaging while still in motion,
leaving a firing position, or extending the AI build past the tested
opening can still cause desyncs.

```sh
for pair in rr ii ir ri; do python3 tools/duel.py --rally --pair "$pair"; done
python3 tools/duel.py --rally --pair ir --allies adaptive
python3 tools/duel.py --rally --pair ri --allies rush --seed 311 --factions 2 1
python3 tools/duel.py --rally --pair ir --seed 91 --factions 2 2
python3 tests/lan_match.py --rally --pair ri --allies adaptive
python3 tests/pilot_matches.py --rally --pair ir --style charge --allies adaptive
node tests/duel_browser.mjs ri rally
node tests/duel_browser.mjs ir rally teams bot
```

The duel test checks travel, full health during deployment, weapons
release, damage, regeneration and who fell first. A UEF win, a win from
the opposite start and a same-faction draw each matched for 1,578 ticks.
The Adaptive allies exercise a second factory while short of mass. The
independent planner defers its extra engineer while income falls below
demand and three engineers are already active. That condition was tested
on these economies and remains provisional on other bases.

## Play 2v2 with native AI teammates

```sh
python3 tools/play.py --pair ii --allies adaptive
python3 tools/play.py --pair id --allies adaptive --bot 2
python3 tools/play.py --pair di --allies rush --bot both
```

`--allies` gives each network player a teammate. Armies 1 and 3 face
armies 2 and 4. Both peers simulate both teammates locally. The installed
peer runs its own AI and the independent peer runs this project's planner.
The teammates do not send orders over the wire. A blue ally panel shows
the other commander's health, factory count and engineers, including work
in progress. You can only order your own army. Losing either commander
loses the match. The same option works with the two LAN launchers below.

The mixed tests below use the shared Duel geometry. The two commanders
advance into range while the AI teammates develop their bases, send
engineers to the opposing starts and begin defenses. The test verifies
combat, winner, construction and all four replay views. It covers these
particular command sequences through the first commander loss. Taking a
different route, fighting the teammate or prolonging the game can desync.
The independent defense site supports construction and has no working gun.
Full production queues and combat tactics are unfinished.

```sh
python3 tools/duel.py --pair di --allies adaptive
python3 tools/duel.py --pair id --allies adaptive
python3 tools/duel.py --pair di --allies rush --seed 311 --factions 2 1
python3 tools/duel.py --pair id --allies rush --seed 311 --factions 2 1
python3 tests/lan_match.py --pair di --allies adaptive
python3 tests/lan_match.py --pair id --allies rush
python3 tests/pilot_matches.py --pair id --allies adaptive --style charge
node tests/duel_browser.mjs id bot teams
```

The Adaptive and Rush runs above completed in 1,458 ticks with the UEF
player winning on opposite sides. The LAN tests use two separate player
processes and the browser test uses one player and one computer pilot in
addition to the two native teammates.

## Front 8v8

Front reuses the Basin terrain. Seven bases on each flank support two
commanders in the valley. The first lost commander decides the match.
Use `--front` on both LAN launchers or run a local game.

```sh
python3 tools/play.py --pair ii --front
python3 tools/play.py --pair id --front --bot 2
python3 tools/play.py --pair di --front --bot both
```

The live engine requires two network seats. With `--bot both`, two
observation-driven pilots send native commands over the network. Each
simulation also runs 14 Rush armies using its own AI scripts. These armies
build factories, pool engineers to construct forward defenses and interrupt
construction in response to approaching enemies. No AI orders for those
armies are supplied by the test. The client reports total allied commander
health and the factory and engineer counts visible to the player.

```sh
python3 tests/pilot_matches.py --front
python3 tests/front_combat.py
for pair in id di; do
    python3 tests/pilot_matches.py --front --pair "$pair" --allies adaptive --seed 91
    python3 tests/pilot_matches.py --front --pair "$pair" --seed 311 --swap
done
python3 tests/lan_match.py --pair id --front
node tests/duel_browser.mjs di bot front
```

The default match suite uses seed 127, UEF against Aeon, and two
charge pilots. It runs `ii`, `dd`, `di` and `id`. Each recorded game
must finish naturally, report the expected winner, reproduce both pilots'
decisions and agree on every tick from all 16 perspectives. Every native
bot must finish a factory, train at least two engineers and advance across
the map. Each side must start a defense near the opposing commander's base.
On the tested build UEF won at tick 1,325 and 1,327 ticks were verified.
Both host directions also passed with Adaptive allies at seed 91 and
with Rush allies at seed 311 and reversed seats. UEF won from seat two
in the reversed match. Each run verified 1,327 ticks.
The browser test captures the battle, an allied base, the strategic view
and the result along with a WebM recording in its run directory.

The separate `front_combat.py` regression delays the two opening moves
until both players have observed beat 90. This lets the flanking commanders
intercept enemy engineers. At seed 127 all four pairings (`dd`, `ii`, `di`,
`id`) lost six Aeon engineers before the commander blast. Two died on
beat 1,339. Wrecks, bouncing fragments and the resumption of base defense
remained in sync through the UEF victory at tick 1,370. Both recordings
reproduced all 1,372 ticks for every army. Run one pairing with
`python3 tests/front_combat.py --pair id`.

These checks cover the tested timings and shared rigs. Other engagements
can still diverge. Reclaim orders, structure wreckage and sustained
production after the opening are unverified. The client only receives
unit observations and does not draw the individual simulation fragments.
The original walking animation also affects Front. Use March Front for moving combat. For a separate test
with sixteen native bots and no network pilots, see [March Front](#march-front-with-sixteen-native-rush-bots).

### Longer March Front games

![An allied Watchtower site beside four generators and a Foundry](docs/watchtower.png)

The central players wait while their fourteen native Rush allies expand.
Both sides use the March walk cycle. Only the two central armies get an
external order. The test issues one move per seat and checks the outcome,
all army views and every tick of both recordings.

```sh
python3 tests/watch.py
python3 tests/watch.py --response --pair ir
python3 tests/watch.py --response --pair ri
node tests/duel_browser.mjs ir march front watch
```

At seed 127, waiting until beat 1,190 let eleven armies start a Watchtower.
Armies 9, 10 and 12 had insufficient resources. The funded bases deployed
engineers or tanks and started another round of engineer production.
UEF won on tick 2,471. All four pairings reproduced all 2,473 ticks.
The number of tanks can change between games as the network moves
land on different ticks. Within a game both peers must make identical
choices. The browser test uses strategic map clicks and captures the
allied construction sites and the final result.

With `--response`, the central players advance at beat 370. The nearby
builders survive longer and keep spending the available mass. No army
starts a Watchtower. After local combat the eighth commander moves west
in response to an alert. Both mixed directions reproduced all 1,653 ticks.

These tests end before the Watchtowers finish. Air combat remains open.
The client receives construction progress for the player's own buildings.
Allied sites appear at full height from the start.

### Contested outposts on March Front

Start two human seats with fourteen Rush allies at seed 127. Around
1:30 on the match clock, order the western commander to (60.5, 64.5)
and the eastern commander to (68.5, 64.5). The AI engineers meet in
the center and share the cost of building two opposing Sentries.

```sh
python3 tools/play.py --pair ir --march --front --allies rush --seed 127
python3 tests/outposts.py
python3 tests/outposts.py --interrupted
node tests/duel_browser.mjs ir march front outposts
python3 tests/outpost_replays.py
```

![The Aeon Sentry and engineers defending a new factory against the western commander](docs/sentry.png)

[Watch the independent client play both seats](docs/outposts.mp4)

* The first test submits moves at beat 905. With both moves delivered
  at 911, both Sentries finished. The UEF commander took 50 tower hits
  and the Aeon commander took five. The western engineers retried the
  factory at (72.5, 60.5) and (80.5, 68.5). Aeon won at tick 2,015.
* The second submits at 985. Three tower sites are interrupted. The
  twelfth commander joins the defense, then receives a factory assignment
  on its way to the alert. Both moves arriving at beat 991 led to a land
  factory at (96.5, 78.5). With the eastern move arriving two ticks
  later the same site became an air factory. Aeon won at tick 2,134.
* The browser test uses the minimap and records the first seat, including
  its defeat. Delivery beats can vary. A pair must agree on the exact
  orders, each tick, winner and all sixteen army perspectives in both
  recordings. The web client turns visible turrets toward impacts.
  In crossfire it leaves out the trail when the shooter is ambiguous.
* The replay test launches five additional reference pairs on loopback.
  It changes destinations and attack time, includes seeds 503 and 777,
  and swaps the factions. The unmodified replay engine runs each
  recording with independent files, checking every gameplay tick
  against the reference and each opening catalog separately.

The towers use independent firing rigs. The engine handles acquisition,
turning, gravity, collisions and targeting after a miss. The AI reserves
the next factory site before starting the tower. The engineer keeps
the current job on failure and advances on completion. The commander's
construction budget includes factories that workers are actively
building. A pending assignment check survives a defense order.

Arbitrary routes and base management remain incomplete. For example,
a reference-only launch at seed 503 with UEF in the west and moves
submitted at 905 toward (58.5, 64.5) and (66.5, 64.5) reported a
discarded game object in the original unit script. The harness rejects
runtime script faults even if the two peers return identical digests.

### Rally Front with original commander geometry

Combine `--rally` and `--front` on both launchers. The central pair
starts closer together here, so the map releases commanders at tick 200
(20 simulation seconds). Order the two central commanders to (60.5, 64.5)
and (68.5, 64.5) early enough to stop before firing. With `--bot 2`, the
second seat does this automatically. Seven AI teammates on each side
build bases and send engineers to construct defenses across the valley.

```sh
python3 tools/play.py --pair ir --rally --front --bot 2
python3 tests/pilot_matches.py --rally --front
for pair in ir ri; do
    python3 tests/pilot_matches.py --rally --front --pair "$pair" --allies adaptive --seed 91
    python3 tests/pilot_matches.py --rally --front --pair "$pair" --swap --seed 311
done
python3 tests/lan_match.py --rally --front --pair ri
node tests/duel_browser.mjs ir rally bot front
```

At seed 127 with Rush teammates and seed 91 with Adaptive teammates,
the UEF team lost six engineers and Aeon lost seven before the commander
blast. UEF won on tick 1,426. Both recordings reproduced all 1,428 ticks
from each of the sixteen perspectives. The commander construction arm
and the native gun share a torso bearing. The independent rigs include
both sets of pivots. In the reversed Rush game at seed 311 only UEF
lost engineers before the blast. Seven died and UEF won from seat two.
Both mixed directions reproduced the full 1,428 ticks.

The reversed game exercises the folded engineer's target pivot and the
order of interrupted factory jobs. The debris count scales with the
width of each light vehicle. This also matters in a siege, where a
destroyed 0.7-wide tank can leave either two or three fragments. The
simulation schedules the death delay even for commanders and structures.
Their full wreckage behavior after the match remains unimplemented.

## Play Quarry with a friend or computer pilots

Quarry is an 8v8 economic race on Delta. Capture deposits with pumps.
The first team to control sixteen active pumps wins. Seven AI allies
per side run independently on each peer. The reference side uses its
installed geometry, AI and gameplay scripts. Both sides need the custom
map and the same private engine build.

```sh
python3 tools/play.py --pair ii --quarry --bot 2
python3 tools/play.py --pair ir --quarry --seed 91
python3 tools/play.py --pair ri --quarry --bot both --seed 91
```

Select a commander or Fitter and click a green deposit, or press **P**
and click the field or strategic map. A pump costs 36 mass and 360 energy.
Control four deposits near your start, then expand toward other deposits.
The team score updates when construction finishes. Scroll out to see the
whole map. Press **Space** to return to your commander.

For separate launchers, use the LAN instructions below with **`--quarry`**
and the same **`--pair ir`** or **`--pair ri`** on both sides. Local loopback
tests used two independent launchers, one pump order per network seat and
fourteen Rush allies. Physical machines on a LAN remain untested.

![Four pumps controlled by the first player in Quarry](docs/quarry.png)

[Watch a complete 36-second accelerated game](docs/quarry.mp4). Both
the screenshot and video show the independent client in an `ii` game.
The browser test controls the first commander through the UI. A mining
pilot controls the other network seat using its own army observations.

```sh
python3 tests/quarry_network.py
python3 tests/quarry_network.py --allies easy
python3 tests/lan_match.py --quarry --pair ir
python3 tests/lan_match.py --quarry --pair ri
node tests/quarry_browser.mjs ir
python3 tests/ai_divergence.py
```

The default network regression uses two mining pilots and fourteen native
Rush bots. At seed 91, all four pairings (`rr`, `ii`, `ir`, `ri`) finished 15–16
at tick 809. It verifies eight construction commands, both histories,
all 811 ticks including the closing packet and all sixteen replay views.
The test also recounts completed pumps in the army views and compares
the results and score history with the map's verdict. With `--allies easy` the suite
uses seed 841. All four pairings finished 11–16 at tick 898 and agreed
for all 900 ticks. The separate
[all-native test](#quarry-economic-victory-with-sixteen-native-ai-players)
uses no pilots. These victories cover economic play. Moving into combat
with original commander geometry can still cause a desync.

The final command deliberately changes only army 3 from Rush to Easy on
one side of a four-army Basin opening. Both peers detected the first
different checksum at tick 10 in both mixed directions, with identical
seeds and the same six human orders.

### Play Quarry against native AI

Use `--opponent` for a single player in a team of eight. The other
fifteen armies run in both simulations. You control army one, and the
second network peer has an empty input schedule and no control socket.
Only your browser window opens. In a mixed game the installed side uses
its own AI and the independent side runs this project's Lua.

```sh
python3 tools/play.py --pair ii --quarry --opponent rush
python3 tools/play.py --pair ir --quarry --opponent adaptive --allies adaptive --seed 311
python3 tools/play.py --pair ri --quarry --opponent easy --allies easy --seed 841
```

`--opponent` sets army two. `--allies` sets the other fourteen computers
and defaults to Rush. The default seed for this mode is 91. In the
browser tests, build pumps at the northwest, southwest, southeast
and northeast corners of the starting base, in that order.

```sh
python3 tests/quarry_network.py --native
python3 tests/quarry_network.py --native --allies adaptive --pair ir
python3 tests/quarry_network.py --native --allies easy --pair ri
node tests/quarry_browser.mjs ir native
node tests/quarry_browser.mjs ri native
```

The Python regression automates the player's four pump orders. The
browser test clicks the field and strategic map. Both use the engine AI
for the opposing commander. The replay audit compares every army's view,
all sixteen outcomes, both command streams and the full scoring history.
It also recounts the pumps and checks that all fifteen AI armies opened
factories. These scores cover different seeds and timings.

| All computers | Seed | Pairs | Final score | Decision tick |
| --- | --- | --- | --- | --- |
| Rush | 91 | `rr`, `ii`, `ir`, `ri` | 17–13 | 816 |
| Adaptive | 311 | `ir`, `ri` | 17–13 | 816 |
| Easy | 841 | `ir`, `ri` | 11–16 | 902 |

For a commander battle, see the [March 1v1 opening](#duel-a-native-ai-commander).

### Quarry raid

The two network seats each build a Foundry, train a Kite, move it into
combat and build one pump. The reference player uses the original model
and weapon scripts. The independent player uses the generated sockets,
a separate turret controller and its own projectile and wreck logic.
The UEF scout survives the fight, but the Aeon team wins the pump race.
Both players can also issue these orders through the browser.

```sh
python3 tests/quarry_network.py --raid
python3 tests/quarry_network.py --raid --pair ri --seed 127
python3 tests/quarry_network.py --raid --pair ir --seed 841
node tests/quarry_browser.mjs ir raid
node tests/quarry_browser.mjs ri raid
python3 tools/review.py RUN_DIRECTORY
```

The automated test checks all eight orders, damage on both scouts,
the casualty, the economic score and all sixteen individual outcomes.
At seed 91, all four pairings finished 15–17 on tick 898. The browser
runs in both host directions and the additional seed 127 and 841 runs
above also finished 15–17. Both recordings reproduced all sixteen views
and all 900 checksums per side including setup and closure. The browser
records the first player's view under the printed run directory.

### Light tanks

Select a Foundry and use **T** to train a Lance. Select it with Tab and
right-click the minimap to deploy. The white circle shows sight range
and the orange circle shows weapon range. The UEF tank has 300 HP, a
range of 18 and a recoiling barrel. The Aeon hover tank has 140 HP,
a range of 26 and a half-second charge before firing. Its gun turns
with the hull. Fire and damage run in the native simulation. The browser
estimates the shot direction from the visible units when a hit has a
single plausible source.

```sh
python3 tests/quarry_network.py --armor
node tests/quarry_browser.mjs ir armor
node tests/quarry_browser.mjs ri armor
python3 tools/review.py RUN_DIRECTORY
```

Each seat builds a Foundry, trains and moves a tank, then starts a
pump. The regression checks both damage sequences. Four hits leave the
UEF tank at 140 HP. Six hits destroy the Aeon tank. The Aeon team wins
15–17 on tick 898. The four pairings and both browser runs at seed 91
agreed on all 900 checksums and all sixteen army views in each recording.
The reference seat keeps its own geometry throughout. Player timing
changes the first shot tick between games.

With an enemy scout sighted, the AI can choose a light tank instead of an
engineer at the factory. Threat and resource demand are sampled independently.
Command timing affects this draw even with the same seed. The AI can build
tanks but does not yet direct their attacks. Factory sites can change the
timing of the transition from walking to building. The Aeon arm now turns
at separate moving and stationary rates. The alternate scout raid with
the east factory at (174.5, 24.5) passed all 900 ticks in both mixed
directions. Run it with `python3 tests/quarry_network.py --offset`.
Unrestricted play remains unverified.

## Separate players on a trusted LAN

Each player needs the same revision and local build above. Only the player
using the reference data needs that installation. The host supplies an
explicit private IPv4 address assigned to their computer. The following
example uses an independent host and a reference guest using the Duel rigs.

```sh
python3 tools/lan.py --host 192.168.1.5 --pair id
```

Send the printed invitation privately to the guest. On the guest's computer
replace INVITATION with the full value and keep the same pair order.

```sh
python3 tools/lan.py --join INVITATION --pair id --reference /path/to/game
```

Use `di` for a reference host with Duel rigs, `ii` for two independent installations.
Both players must choose the same options. The launcher starts only one
seat, verifies only its local data and opens a local browser tab. It exchanges
the native ICE addresses, pinned catalog reports and final test receipts over
a direct TCP connection. The engines use their own UDP game channel for
orders and checksums. This requires direct reachability. There is no relay,
lobby or shared directory. Invitations expire after one connection attempt
or three minutes. Signalling is plaintext. Use only with a trusted peer and
network. Do not expose this experiment to the Internet.

Run `python3 tests/lan_match.py` to exercise six pairings with two
separate launchers on loopback. The mixed tests send input through each
player's local HTTP service. Both sides compare the full command payloads
and source checksum histories using SHA-256 receipts. Every displayed tick
must be present. At a natural game end, the launchers also exchange up to
16 final digests over TCP because a recording can close before all UDP
checksums are written. The overlap must match and neither source may have
an interior gap. See the [terminal checks](interop/README.md#terminal-checks). Each recorder also compares simultaneous checksums from any
extra ticks the simulation ran ahead of the display. This has been tested
on one Mac. A physical two-computer test is still outstanding.

For a full invitation-based battle, use `--quarry --seed 91` with
`--pair ir` or `--pair ri` on both launchers. The automated equivalent
sends all eight orders through the local player services. It checks
the tank damage, pump score, command bytes, live checksums and both
recordings from all sixteen perspectives.

```sh
python3 tests/lan_match.py --armor --pair ir
python3 tests/lan_match.py --armor --pair ri
python3 tools/review.py HOST_DIRECTORY --guest GUEST_DIRECTORY
```

The last command repeats the audit when both local seat directories
are available. Use the host's directory first regardless of faction.
It checks the receipts against the recorded data before replaying.
The launchers exchange no replay files during play.

## Clean install test

```sh
python3 tests/clean_install.py
python3 tests/clean_install.py --compare /path/to/game
python3 tests/clean_install.py --compare /path/to/game --armor
python3 tests/clean_install.py --compare /path/to/game --armor --combat
python3 tests/clean_install.py --compare /path/to/game --march
python3 tests/clean_install.py --compare /path/to/game --march-allies easy
python3 tests/clean_install.py --compare /path/to/game --delta
```

The first command exports the current Git commit, extracts it twice,
installs Node dependencies independently and builds two private peers from
the local headless build. Pass `--build /path/to/ninja/build` to select
a different build directory. The test runs a complete Quarry match with
two separate launchers on loopback. Both independent seats receive a
nonexistent reference path. It checks each engine's recorded search paths
against that installation's own `rigs`, `lua` and `maps` directories.

The optional second command repeats the clean install and adds both mixed
directions on Quarry with stock geometry and on Basin with shared rigs.
The third command adds the tank engagement and all-army replay audit to
each Quarry game. With `--combat`, the independent pair and each mixed
pair with original rigs also play Siege, 2v2 Rally with Adaptive allies and
8v8 Rally Front with Rush allies. The test checks the reference mount
list for the installed unit archive.

The `--march` command focuses on March. It exercises 2v2 with Adaptive allies
and 8v8 with Rush allies. Both independent seats and the two mixed
directions completed all six games. Use `--march-allies easy` for the
same team sizes with Easy on seed 841. Combine `--march` with `--combat`
to add these cases to the longer suite. Use `--delta` to test Delta Duel
with the same isolated installations.

Each launcher checks both command sources, the tick history and the
outcome. The test retains the exported source, builds and receipts in
the printed directory. See `installed.json` for the commit, archive hash,
run paths and match results. Keep this directory private.

## Native lockstep test

Use Python 3.9+ and a separately built scfa-re **headless** executable with
`--live-match` support. Tested on macOS arm64 with engine commit
`3b137b2cb`. The default path is `../scfa-re/build/macos-clang-arm64-release/headless`.
Override with `--engine PATH`. Only the reference tests need a local Forged Alliance
installation in `../game` or `--reference PATH`. Basin uses a temporary mount file to expose the same map to stock game data.
The reference peer loads the original game archives and its own Lua scripts.
The independent peer mounts only this repository's `lua/`, `rigs/` and `maps/`.
Neither loads a FAF update. For a stock map, `--pair rr --map scmp_001` uses
the original `bin/SupComDataPath.lua` directly.

```sh
python3 -m unittest discover -s tests
python3 tools/terrain.py
python3 tools/lockstep.py --pair ii
python3 tools/lockstep.py --pair ii --negative
python3 tools/lockstep.py --pair rr
python3 tools/lockstep.py --pair rr --negative
```

Use `i` for independent and `r` for reference.
The two letters identify the native ICE offerer and answerer in that order.
The game uses peer-to-peer lockstep. No lobby or authoritative host is involved.
Each run creates a private directory under `.runs/` with two separate
preferences paths, signal exchange, engine logs, traffic counts, commands,
checksums and both replay captures. Keep this directory private. Recordings
can include map text and other installation data.

The smoke test issues three moves from each seat over an actual loopback link.
It requires ticks 0 through 60 inclusive, both complete source checksum streams
in **both** recordings, identical command bytes and issue ticks, and zero
live desync reports. The engine's replay verdict assumes a 50-tick checksum
period and skips that check at period 1. The verifier independently reads
every tick at period 1. A scheduled stop returns engine code 2 and does not
count as a finished game. The negative control changes one launch seed and
requires divergent simulation digests and live desync reports at both peers.

A direct stock launch logs a missing user preference binding and an unavailable
texture prefetch type at startup. The latter interrupts setup for stock AI.
Use the installed AI benchmarks below for bot runs. The Basin reference
profiles also exclude the unsupported texture prefetch requests so the
installed initialization hook can finish. The preference warning remains.

## Mixed compatibility

```sh
python3 tools/lockstep.py --pair ri --last 410
python3 tools/lockstep.py --pair ir --last 410
```

**These commands currently fail on the stock engine.** Beat zero checksums
the rules, including the full blueprint and mesh catalog. The two catalogs
differ. Both peers report that discrepancy. The JSON report separates the
first differing tick from the first difference after initialization. The
test still fails for any difference. With factions 1 and 2 on Basin, the
opening movement and economy have matched after tick zero through the
beacon's expiry. Faction 3 has an additional entity on the reference side
from the first gameplay tick. No support for arbitrary orders or longer
matches is implied. The timing of scheduled moves depends on the host
clock. Preserve a pair of recordings to reproduce an exact input stream.

## Distribution

This repository's work is licensed under [GPLv3](LICENSE).
The engine is a separate prerequisite with [its own license](https://github.com/Draiget/scfa-re/blob/master/LICENSE).
No engine source, engine binaries, retail assets, FAF archives or reference
recordings belong in this repository.

## Negotiated opening on a local build

The [Basin experiment](interop/README.md) adds an opt-in catalog exchange
to a separate local build. Both sides validate the original fingerprints
and bind the two catalogs together at tick zero. The unmodified protocol
remains the default. The same handshake runs in the two-launcher test.

```sh
python3 tools/build_peer.py
python3 tools/lockstep.py --pair ri --negotiate --last 500
python3 tools/lockstep.py --pair ir --negotiate --last 500
python3 tools/matrix.py
```

Pass the printed run directory to `python3 tools/review.py RUN_DIRECTORY`
to replay both recordings with each army in focus. This checks the recorded
inputs against the live digests and compares both armies' observed positions,
health, economy, contacts and orders at each tick.

## Scouting regression

```sh
python3 tools/scout.py --pair ii
python3 tools/scout.py --pair rr
python3 tools/scout.py --pair ri
python3 tools/scout.py --pair ir
python3 tools/scout.py --pair ri --turn
python3 tools/scout.py --pair ir --turn
```

The patrol issues a move during deployment. Both commanders hold the order
until their command queues unlock, approach to just outside firing range,
detect each other and return to their own sides. The test verifies both
recordings, both army views, acquisition and loss of contact and the absence of
damage through tick 480. Under the negotiated protocol this works in both
mixed directions. The contact may appear to one army a tick before the other.
The `--turn` cases issue the first move before the deployment hold. They
check that the arrival beacon starts upright even while its owner turns.
Previously, inheriting a rounding error from that turn changed tick 30.

## Siege on Basin

![Independent tank formation attacking the UEF commander](docs/basin-siege.png)

An Aeon army can defeat a stationary UEF or Aeon commander in a complete
mixed match. Both `ir` and `ri` keep the installed reference commander
files. Both players use the same custom Basin map and its first-loss rule.

```sh
python3 tests/siege.py
python3 tests/siege.py --pair ir --seed 311
python3 tests/siege.py --defender 2
python3 tests/lan_match.py --siege --pair ir
python3 tests/lan_match.py --siege --pair ri
node tests/siege_browser.mjs ri
node tests/squad.mjs
node tests/siege_browser.mjs ir group
node tests/siege_browser.mjs ri group
```

The first command plays all four standard pairings. The LAN tests open
two launchers over loopback with separate data roots and use the HTTP
order endpoints. The browser test drives clicks and keys on both seats,
records the attacker's screen and saves PNGs and a WebM in the run folder.
Each network test replays both recordings and compares the native checksums
and army observations at every tick.

![Four Lances selected outside a Foundry in an independent match](docs/control-group.png)

The group variant uses a scout and four tanks. It saves a control group,
selects the tanks by dragging a rectangle and sends them to a staging
point. It queues an attack-move, recalls the group and uses one direct
move to close the distance. The test checks all twelve tank orders by
unit, destination, order type and queue flag. An attack-move alone can
stop just outside effective firing range here.

To play the encounter, run `python3 tools/play.py --pair ir` or use the
LAN launchers with `--pair ir`. Keep both commanders at their starts.

1. On the west side, build a Dynamo to the west at (18, 64).
2. On the east side, build a Foundry at (96, 64). Once built, select it
   with Tab, press K to order a Kite and press T four times to queue Lances.
3. Send the Kite to (47.5, 69.5). Its vision lets tanks fire from beyond
   the commander's range. Send each Lance west as it comes out. The test
   sends three to x = 47.5 and one closer to x = 44.5 to draw counterfire.

The standard regression checks that the commander hits the exposed
140 HP tank for 100 damage and destroys it, then takes over 300 hits.
The reactor blast destroys the other vehicles and leaves the Dynamo
at 100 HP. Arrival times can affect the result. A tank pushing the Kite
out of sight can leave only a radar track. The UI shows an impact for
observed damage and draws a trail only when a single visible gun is in
range. The engine supplies health changes and visibility, without naming
the shooter in the observation.

The standard models in `rigs/standard` provide UEF and Aeon firing
chains and targeting positions in the resting pose. The generator uses
single-precision functional coordinates and axes. It has no render
triangles. The independent foot cycle does not reproduce moving weapon
mounts. The tests cover stationary counterfire for both factions. Movement
during combat can still cause desyncs.

## Complete duels

```sh
python3 tools/duel.py --pair ii
python3 tools/duel.py --pair rr
python3 tools/duel.py --pair dd
python3 tools/duel.py --pair di
python3 tools/duel.py --pair id
python3 tools/duel.py --pair di --seed 991 --factions 2 1
python3 tools/duel.py --pair id --seed 1250 --factions 1 1
python3 tools/duel.py --pair di --seed 24 --factions 2 2
node tests/duel_browser.mjs id
```

Each automated duel delivers one movement command per seat. Native targeting
and combat determine the outcome. The test requires a native game-over packet,
a map verdict, sustained damage, regeneration, a commander loss and agreement
between the observed loss order and the winner. It replays both captures from
each perspective. The browser test issues actual minimap clicks and checks
both result screens. Its PNGs and WebM are under the printed run directory.
The screenshot above was captured with `ii`.

The `rr` game uses the original motion geometry on both seats. The `d`
profile substitutes only the UEF and Aeon commander skeletons and walk
cycles through a temporary search path. The reference installation stays
intact. When `d` is present the independent player uses `bin/Duel.lua`
to select the shared rig as well. Otherwise `bin/SupComDataPath.lua`
loads both standard models first. Run `python3 tools/duelrig.py` to
recreate all six rig files and the two March map clips.
The reference player keeps the installed engineer models and animation.
The independent player uses the target points in `tools/rig.py`. These
affect projectile trajectories in Front and Delta.
The independent geometry has fixed weapon mounts and moving feet. The
reference walk cycle also moves the muzzle and aim points. Using the
original motion geometry on just one seat changed the first projectile's
transform at tick 232 in a recorded test. Native checksums rejected it on
both peers. Changing geometry changes the game, even though the scripts
are untouched. Neither this test nor the earlier movement tests establish
full reference compatibility.

The shared-rig tests cover a head-on encounter. [March](#march) adds
movement and construction during a firefight. Compatibility remains
unverified for arbitrary maneuvers, other structures, destruction of bases,
upgrades, orders against specific targets or other maps. A successful
Duel ends on the first loss. A longer simulation of the aftermath, wreckage
and stock victory processing is outside this mode.

## Power generation regression

```sh
python3 tools/rig.py
python3 tools/power.py --pair rr
python3 tools/power.py --pair ii
python3 tools/power.py --pair ri
python3 tools/power.py --pair ir
python3 tools/power.py --pair ir --seed 991 --factions 2 1
python3 tools/power.py --pair ri --seed 383 --factions 1 1 --vertical
```

The rig generator reproduces the fallback four-joint construction arm in
`lua/marshal.scm`. This is a headless skeleton with no render geometry.
The renderer builds its own models. The live driver issues a native
`BuildMobile` order on each seat. The test checks both recordings and both
views through tick 420, including terrain leveling, progress from 1 to
600 health, 75 mass and 750 energy spent net of refunds, and an additional
20 energy per second per army.

These cases cover single nearby sites on the cardinal axes. Arbitrary
angles, movement to distant jobs, interruption, assistance and adjacency
bonuses are unverified. The preview snaps to a grid. The engine decides
whether the site is buildable.

## Radar scouts

Select a completed Foundry and click **Kite** or press **K**. Select the
scout with Tab after it leaves the rail. The white circle on the minimap
shows visual range (24). The blue circle shows radar range (45 for UEF,
50 for Aeon). A yellow question mark marks an unidentified contact.
The engine supplies the information visible to that army.

![A Kite scout and its two sensor ranges in an independent game](docs/kite.png)

```sh
python3 tools/build_peer.py
for pair in rr ii ri ir; do node tests/play_browser.mjs "$pair" recon; done
python3 tools/review.py RUN_DIRECTORY
```

The browser test operates both seats. It checks the six orders, both
completed scouts and the radar contacts at the end of an 821-tick run.
Run the review command with each printed directory to compare the two
recordings and every observed tick. The mixed cases use the installed
models on the reference peer. For a complete match that includes
scout fire with those models, see the [Quarry raid](#quarry-raid).

## Vehicle veterancy

A surviving Lance earns a rank for every three enemy kills. A Kite needs
two. Select the vehicle to see its gold star, rank and current health.
Each rank adds 10% of the base hull to maximum health and one HP per
second to regeneration. Promotions replace the previous bonus, so the
health change can exceed the difference between the old and new caps.

![An independent Aeon Lance at rank one under fire on March](docs/veterancy.png)

[Watch the complete independent match](docs/veterancy.mp4). Both commanders
build factories. The Aeon tank intercepts six UEF engineers, takes fire
from the scout and earns a second rank. The two commanders then attack
through the pass. The recorded game ends with a UEF victory. The test
checks the rank display, both players' outcomes and both replay histories.

```sh
python3 tests/veterancy.py --pair ii
node tests/veterancy_browser.mjs ii
```

With the reference installed, run each line below to exercise all four
pairings. The faction flag selects the side receiving the promotion.
Pass `--pair ir` or `--pair ri` to run one host direction.

```sh
python3 tests/veterancy.py --faction 1
python3 tests/veterancy.py --faction 2
python3 tests/veterancy.py --faction 1 --scout
python3 tests/veterancy.py --faction 2 --scout
```

| Vehicle | Initial HP | Rank one | Rank two tested | Network commands |
| --- | ---: | ---: | ---: | ---: |
| UEF Lance | 300 | 330 | 360 | 20 |
| Aeon Lance | 140 | 154 | 168 | 20 |
| UEF Kite | 29 | 31.9 | — | 12 |
| Aeon Kite | 20 | 22 | — | 12 |

All 16 matches on March seed 127 finished with zero mismatches over
64,744 ticks in total. Live input timing can vary across runs. Within
each match both simulations and their replays must agree on every tick.
The tests compare each promotion to the actual casualty tick and check
regeneration after a hit. The Aeon tank also takes damage before its
second promotion. Higher ranks, shared kill credit, commander upgrades
and other target classes remain unverified.

## Scout battle and commander duel

```sh
python3 tests/raid.py --pair rr
python3 tests/raid.py
node tests/duel_browser.mjs id raid
python3 tools/review.py RUN_DIRECTORY
```

The first command tests two reference peers using their own geometry.
The second runs `ii`, `dd`, `di` and `id`. Use `--pair ii` for a standalone
test. The two human command sources issue four real orders each. Both
commanders build a Foundry and each factory launches a Kite. The scouts
move to opposite sides of the northern clearing, detect one another on
radar and then exchange fire. The test checks both health histories and
requires the UEF scout to survive. Both commanders then attack-move
to the south. On seed 127 the UEF won on tick 2,243. The test requires
the native game ending, all eight orders, sustained commander damage
and matching replays from both perspectives.

The browser run uses two player views and records the first one. As with
other interactive runs, command ticks can vary. The client infers a scout
trail from a visible hit when it sees one plausible shooter. The simulation
controls targeting, impact, radar loss and wreckage. Only the independent
side loads the scout sockets generated by `tools/rig.py`. These use measured
functional axis heights, pitch and barrel lengths. A local comparison
against the original geometry matched through the scout engagement and
first differed at tick 1,016 during commander combat. Use `--march`
or the `d` profile for the full raid.

## Factory and engineer regression

Rebuild the private peer for the extra input commands. See the
[engine changes](interop/README.md). The interactive test uses the same
orders as the browser. Each seat places a land factory, trains an engineer,
moves the engineer off the deck and orders it to build a generator.

```sh
python3 tools/build_peer.py
for pair in rr ii ri ir; do python3 tools/industry.py --pair "$pair"; done
python3 tools/industry.py --pair ir --seed 991 --factions 2 1
node tests/play_browser.mjs ri industry
```

![A Fitter building a Dynamo in an independent client session](docs/basin-fitter.png)

The test requires all eight commands on the wire through tick 1040 and
checks both replays, army views and local simulation logs through tick
1048. It checks construction progress, the correct builder and faction for
each order, completed hit points, 740 mass capacity and 40 energy per
second. The reference seat retains its installed commander geometry.
These cases exercise production in isolation. They do not verify attacks
on a factory or engineer, cancellation, multiple queued units, assisting
construction or bases in prolonged combat. The client shows one active
construction progress bar. When several builders are nearby the beam
origin is estimated from distance.


## Mixed AI openings on Basin and Delta

Rebuild the local peer after changing versions. Then run the full matrix
or select one pairing.

```sh
python3 tools/build_peer.py
python3 tools/ai_opening.py
python3 tools/ai_opening.py --map delta
python3 tools/ai_opening.py --pair ir --personality rush --seed 311 --factions 2 1
```

Two network peers each send three real orders. On Basin, army 3 is allied
with player 1 and army 4 with player 2. On Delta, each team has one network
seat and seven native bots. Each simulation controls every bot.
On a mixed pair the reference seat runs its installed AI while the independent
seat uses `lua/sim/opening.lua` and `lua/sim/expansion.lua`. Neither sends the other
its bot decisions. The test checks both wire histories in each recording
through tick 943 on Basin and tick 1,278 on Delta. The engine can still be sending the last checksums
when a timed run stops, so the test runs eight more ticks. It compares
both simulation logs, both replays and every army view through tick 951
on Basin and tick 1,286 on Delta.
It also checks all extra ticks for which both wire sources have reported
checksums, including those beyond the displayed stop.

Each bot must finish two generators at ticks 159 and 303, start a factory
at 305 and gain 80 mass capacity at 606. Engineer construction must start
at 608. The first engineer rolls out at tick 739, adds 10 mass capacity
and drives away from the assembly rail. Easy begins a second engineer
at 778. Rush and Adaptive start theirs at 759. On Basin the second engineer
adds another 10 mass capacity at 908 for Easy or 889 for Rush and
Adaptive. The next one starts 39 ticks later on Basin. On Delta the
Rush factories start a third engineer after 20 ticks, at tick 909. The factory receives an
discount of 1/64 on energy per connected generator and 1/40 on mass per
connected pump. Only finished structures connect. Its four-joint headless
build platform is generated by `tools/rig.py`. On Delta the test checks
each base for both completed and unfinished extractors. At tick 838 the
14 Rush bots have 25 active pumps and another 14 in progress. On tick
1,059, eight factories start a scout, one starts a fourth engineer and
five have yet to start their next product. The first scouts head out at
ticks 1,111 and 1,112. The test checks every subsequent scout and engineer
start through tick 1,286. See `bases.json` in each run.

| Map | Personality | Seed | Player factions | Tested pairings |
| --- | --- | --- | --- | --- |
| Basin | Adaptive | 127 | UEF, Aeon | rr, ii, ri, ir |
| Basin | Easy | 91 | UEF, Aeon | ri, ir |
| Basin | Rush | 311 | Aeon, UEF | ri, ir |
| Delta | Rush | 91 | UEF, Aeon | rr, ii, ri, ir |

These are **timed team openings**. The independent planner covers the
initial build layout, resource reservations, path checks and periodic
threat queries. Delta has 64 mass deposits. The planner calls the engine
to choose between legal extractor sites. The reference uses its original
geometry in these mixed runs. The first engineer can reserve a deposit
or head for an opposing base. Engineers can move on to a new deposit
after finishing a pump and retry rejected orders. The planner samples
five seconds of income and demand to decide when to add power. It checks
for free deposits on a separate timer, can assist an ally at a contested
deposit and trains a scout once three engineers have been assigned to
local extraction. Two advance parties can leave the local workforce.
The next replacement engineer can search farther afield. Scouts receive
orders in army order every five seconds. Their opening search covers the
first eight army slots. The network test stops before team victory.
In a longer mixed run the first unequal wire checksum was tick 1,295.
The original AI starts Aeon `ual0106` and `ual0103` units and the
independent AI still requests scouts. The engine can send several ticks
ahead of the display. A run with the display stopping at tick 1,294
therefore failed the wire check as well.

## Watch a live 8v8 AI game

After building the private peer and installing the client, run any of these games
without an original installation. Click **View army** to switch between
the two lead armies. Each view follows that army's normal visibility.
Tab selects another unit and Space centers the camera.

```sh
python3 tools/play.py --pair ii --watch marchfront
python3 tools/play.py --pair ii --watch firstblood
python3 tools/play.py --pair ii --watch quarry
```

For a mixed game on the same machine, use `ir` or `ri` and specify
`--reference /path/to/game` if needed. March Front and First Blood
default to Rush and seed 127. Quarry uses an Adaptive lead with fifteen Rush
armies and seed 91. Use `--allies` to set all sixteen personalities and
`--lead` to override army one. The tables below list the tested setups.

```sh
python3 tools/play.py --pair ir --watch marchfront
python3 tools/play.py --pair ri --watch marchfront --allies adaptive --seed 91
python3 tools/play.py --pair ir --watch marchfront --allies easy --seed 841
python3 tools/play.py --pair ir --watch firstblood --allies easy --seed 841
python3 tools/play.py --pair ri --watch quarry --allies adaptive --lead rush --seed 311 --factions 2 1
```

![Independent UEF base in First Blood](docs/firstblood.png)

[Watch the independent game through first loss](docs/firstblood.mp4)

Both peers exchange native checksums over UDP. The shared map assigns
the two network armies to the native AI before creating the army brains.
Each peer simulates all sixteen armies with its own game files. The
spectator cannot submit orders. Both input schedules must be empty.
For live games with actual player orders, see [Quarry](#play-quarry-with-a-friend-or-computer-pilots)
and [March](#march).

```sh
python3 tests/native_network.py --map firstblood
python3 tests/native_network.py --map quarry
python3 tests/native_network.py --map firstblood --pair ir --all-seeds
python3 tests/native_network.py --map quarry --pair ri --all-seeds
node tests/native_browser.mjs ii firstblood
```

The first two commands each test `ii`, `rr`, `ir` and `ri` at the default
seed. Both mixed directions also passed all four seeds on each map.
The test checks both streams, each army's result and every army's view
in both replays. All sixteen armies must independently complete a land
factory and an engineer. Gameplay checksums from tick one through the
decision must match the recorded digest of the offline reference game.
The opening catalog and final non-advancing network tick are checked
separately by the live audit. These checks cover local UDP peers.

## First Blood with sixteen native AI players

First Blood uses the March Front starting positions and shared commander
walk cycle. The first team to lose a completed mobile unit loses the
battle. Simultaneous losses draw. A replacement rolling off the production
line on the same tick cannot hide a casualty. Unfinished units and buildings
do not count.

Run an independent game on the unmodified server, then test all four games.
Use the third command for a separate comparison with the installed game.

```sh
python3 tools/bot_game.py --independent --map firstblood --seed 127 --lead rush --others rush
python3 tests/first_blood.py
python3 tests/first_blood.py --compare ../game
```

The server and replay client run each army's AI locally. There are no network
seats or scripted orders in these tests. Each game must finish naturally.
The test checks the native catalogs separately, checks every gameplay
checksum against the reference trace and verifies the identity of the
casualty and all sixteen results. Each server and replay reported a win
for team one after the second army lost its first engineer.

| Seed | All armies | Sides | Decision tick |
| --- | --- | --- | --- |
| 127 | Rush | UEF vs Aeon | 1,115 |
| 91 | Adaptive | UEF vs Aeon | 1,115 |
| 311 | Rush | Aeon vs UEF | 888 |
| 841 | Easy | UEF vs Aeon | 1,012 |

The Easy match exercises resource patrols, an energy discount changing
during production, interrupted construction and reclaiming a mobile
enemy. The Rush and Adaptive openings include forward crews trying to
capture structures at occupied sites. March Front continues past the first
casualty and exercises the actual transfers.

## March Front with sixteen native Rush bots

The teams fight until one loses a commander. Run
`python3 tools/play.py --watch marchfront --pair ii` to watch an independent
game or use `--pair ir` or `--pair ri` with an installed opponent.

![UEF base before the first factory changes hands](docs/march-front.png)

[Watch the independent game through commander loss](docs/march-front.mp4)

This regression uses UEF against Aeon with seed 127. Both live
peers simulate all sixteen armies. No external orders are sent. Run just
the independent pair, run all four pairings, or add a separate unmodified
server and replay check with the third command. The fourth command records
the spectator client and checks that neither army accepts player input.

```sh
python3 tests/capture.py --pair ii
python3 tests/capture.py
python3 tests/capture.py --server /path/to/server
node tests/native_browser.mjs ii marchfront
```

The test follows each structure at its original location. Its native ID
changes on transfer, and a later unit can reuse the old ID.

| Tick | Structure | From army | To army |
| --- | --- | --- | --- |
| 1,145 | UEF generator | 1 | 12 |
| 1,183 | UEF generator | 1 | 12 |
| 1,196 | Aeon generator | 2 | 7 |
| 1,264 | Aeon generator | 2 | 5 |
| 1,290 | UEF land factory | 1 | 12 |
| 1,312 | Damaged UEF generator | 1 | 12 |
| 1,376 | Aeon land factory | 2 | 11 |
| 1,399 | Aeon generator | 2 | 11 |
| 1,421 | Aeon generator | 2 | 11 |

Capturing a factory cancels its unfinished unit. The test checks an engineer
in the UEF factory and a light tank in the Aeon one. Army 7 loses its
captured generator at tick 1,436 and army 5 loses its own at tick 1,645.
Army 11 loses a generator at tick 1,719.
The blast hits its neighbor at tick 1,721, reducing health from 356 to 106.
The test also checks the loss of army 11's captured factory at tick 1,837
and the remaining generator at 1,856. The damaged UEF generator falls in the final
commander blast. The other three captured structures stay with army 12.

The test follows the first scout from army 16 as it crosses the map. By
tick 2,448 the army fields three tanks and three scouts. Army 8's radar
switches on at tick 2,407. Its contact list grows from 124 to 145 entries
and the opposing commander becomes visible on radar.

At tick 2,451 army 16 forms a guard platoon of three light tanks and
two scouts. A reserve engineer starts an anti-air tower at tick 2,640.
Two scouts leave separate factories for different enemy bases. Army 16
starts a Skipper assault bot at tick 2,714. The platoon pursues an
enemy scout at tick 3,284 with tanks in the center of the formation.
The UEF commander has 63 HP at tick 3,403 and dies on the next tick.
Aeon wins at tick 3,405. The blast leaves its lead commander at 8,501 HP.

The test checks all 3,405 gameplay checksums against an unmodified
reference server, both network sources, every army's result and all
sixteen views in both replays. The opening catalog and non-advancing
final tick bring the live total to 3,407. As in the other natural finishes,
the live audit checks both native peer logs for any final checksums
that arrived after the recorder closed.

To check radar selection in a recorded frame, pass the printed pair directory
to `node tests/capture_browser.mjs RUN_DIRECTORY`. It loads army 8 at tick
1,608 in Chrome and saves `beacon.png` in that directory. This rendering test
uses a saved view and sends no live orders.

This result covers the specified lineup, map rule and seed. The outpost
schedules, factory choices, guard formation, commander alerts and reserve
jobs are partial implementations. The Rush match exercises Aeon Skipper
production through 78 percent completion. Its rollout and gun are unverified.

### Rush with the factions reversed

At seed 311, Aeon starts on the left and UEF on the right. All sixteen
armies use Rush. Watch locally with `ii` or use `ir` or `ri` with the
reference files on one peer.

```sh
python3 tools/play.py --pair ii --watch marchfront --allies rush --factions 2 1 --seed 311
python3 tests/reversed_front.py
python3 tests/reversed_front.py --server /path/to/server
node tests/native_browser.mjs ii marchfront reversed
```

[Watch the independent match](docs/reversed.mp4)

![Aeon base during the reversed Rush match](docs/reversed.png)

The UEF commander's pod staging category affects movement around
engineers. Adding it resolved the first checksum difference at tick
1,073. The second UEF land factory starts at (75.5, 56.5) on tick
1,395. A commander responding to an earlier alarm advances from
(81.5, 68.2) at tick 1,519 to (65.9, 58.5) by tick 2,002.

The Aeon commander salvages wreckage as the base comes under fire.
Reclaimed mass rises from 52.1 to 84.2 between ticks 1,475 and 1,480.
A generator explosion kills a Fitter at full health on tick 1,751.
The Aeon commander has 36 HP on tick 2,875 and dies one tick later.
UEF wins on tick 2,877 with 9,293 HP left on its lead commander.

The regression checks all 2,879 live ticks in each of the four pairings,
including the opening and closing ticks. It verifies all sixteen army
views in both replays and compares the gameplay checksums with a trace
from the unmodified reference server. The mixed runs needed the final
two checksums in one direction and one in the other from the overlapping
peer logs because one recording closed early in each match.

## March Front with sixteen native Adaptive bots

At seed 91, Aeon defeats UEF on tick 4,152. Both sides simulate all
sixteen armies from the opening to the first commander loss. The two
network sources exchange checksums and send no player orders. Watch the
match with the first command. Use `--pair ir` or `--pair ri` to include
an installed reference player.

```sh
python3 tools/play.py --pair ii --watch marchfront --allies adaptive --seed 91
node tests/native_browser.mjs ii marchfront adaptive
```

![UEF builds a tank as Aeon engineers enter the base](docs/adaptive.png)

[Watch the independent Adaptive match through victory](docs/adaptive.mp4)

The full regression compares all 4,154 live ticks, including the catalog
check and one final tick after victory. Both recordings must reproduce
every army's observations and final result. For both Rush and Adaptive,
the gameplay checksums must also match the sequence measured with
the original files on an unmodified server. The first command below needs
only the independent data. The second checks all four pairings. The third
also regenerates both offline server histories.

```sh
python3 tests/transfer.py --pair ii
python3 tests/transfer.py
python3 tests/transfer.py --server /path/to/server
```

The test follows a tank near the captured base at (82.3, 68.3).

| Tick | Owner | Aeon light tank |
| --- | --- | --- |
| 1,437 | Army 2 | 140 of 140 HP |
| 1,438 | Army 2 | Third kill raises the cap to 154 HP |
| 1,670 | Army 2 | Five kills, still at 154 HP |
| 1,671 | Army 3 | New entity ID, same 154 HP and partial progress |
| 1,710 | Army 3 | Sixth kill raises the cap to 168 HP |
| 1,756 | Army 3 | 5.7 of 168 HP |
| 1,757 | Neither | Tank gone from both armies |

The game restores the health cap and regeneration after the engine
transfers the unit. The view check matters because a wrong cap on a
captured vehicle can leave the live checksum unchanged. AI bases using
the same production plan share a response cooldown, even across armies.
Factories ask the engine when a vehicle has cleared the exit before
choosing the next job. Construction retries, economy thresholds and
defense decisions outside the measured battles remain incomplete.

The same test follows five other armies through the next construction
and combat orders. The coordinates below use the map's X and Z axes.

| Army | Ticks | Observation |
| --- | --- | --- |
| 14 | 1,951–2,359 | A replacement generator at (102.5, 100.5) reaches 600 HP. |
| 12 | 1,960–2,171 | An engineer adds radar at (116.5, 80.5) after building air defense. |
| 7 | 2,420–2,421 | A UEF commander bolt strikes its own unfinished hangar. Damage and construction decay reduce health from 1,565.4 to 1,463.2. |
| 16 | 2,760–2,800 | A scout moves from (111.5, 114.4) to (112.5, 115.7) on the outpost dispatch schedule. |
| 16 | 3,535 | A new radar at (116.5, 112.5) is 43% complete. |
| 12 | 3,630–3,800 | An outpost sends a guard group. Its scout crosses from (108.5, 81.5) to (70.2, 68.2). |
| 13 | 3,919–3,958 | A finished engineer descends from the hangar, rolls south and clears the way for a second engineer. |

The hangar uses a five-tick lift generated by `tools/rig.py`. The test
checks the same engineer's height and exit path, then checks for a new
engineer on the rail.

### Compare another lineup offline

`--compare` runs two separate server sessions and replays both. It checks
the native rules against each catalog, compares all gameplay ticks and
checks each army's outcome and timing. The second run's directory contains
`comparison.json`. A different length, outcome or checksum fails the
command even if both individual games replay successfully.

```sh
python3 tools/bot_game.py --compare --server /path/to/server --map marchfront --lead adaptive --others adaptive --seed 91
```

## March Front with sixteen native Easy bots

Seed 841 pits eight UEF commanders against eight Aeon commanders. Army 1
has 49 HP at tick 4,087. Its commander dies one tick later and team 2 wins
at tick 4,089. Both recordings cover 4,091 ticks including the opening rules
and final exchange. The two network seats send checksums and empty command
schedules. Each installation runs all sixteen brains.

```sh
python3 tools/play.py --pair ii --watch marchfront --allies easy --seed 841
python3 tests/easy_front.py --pair ii
python3 tests/easy_front.py
python3 tests/easy_front.py --pair ir --server /path/to/server
node tests/native_browser.mjs ii marchfront easy
```

[Watch the independent Easy 8v8 match from both bases](docs/easy.mp4)

Omit `--pair` on the Python test to exercise all four pairings. The test
compares every gameplay tick to a digest measured with the original files
on the unmodified server. It replays each recording from every army and
checks all sixteen outcomes. The optional `--server` run rechecks the
baseline on each distinct installation in the selected pairing.

For the browser checks below, replace `RUN_DIRECTORY` with the pair
directory printed by the Python test. The browser reads the recorded
observations, selects the requested vehicle and checks its unit panel.

```sh
node tests/capture_browser.mjs RUN_DIRECTORY
node tests/capture_browser.mjs RUN_DIRECTORY volley
```

![Army 1’s last Skipper approaches the enemy commander](docs/skipper.png)

Easy sends three scouts out and holds another in reserve. The UEF yard
starts its first Skipper at tick 1,886. Four have deployed by tick 2,495.
Two die together when a generator explodes. The last fires while moving
and dies at tick 2,532. The Aeon hangar rolls an engineer east at tick
2,805 and starts its next one at tick 2,844.

The UEF Skipper has separate torso and arm controllers. Its vertical arm
bearings select pitch before yaw. March uses an original leg animation
generated by `tools/duelrig.py` so the aim controllers own the upper body.
This shared map rule also applies on March Front, First Blood and Delta
Duel. The headless rigs and collision surfaces come from `tools/rig.py`
and `lua/factories.lua`. Assault bots are available to the AI only.

Army 10 starts a Volley at tick 2,891 and another at 3,268. The battery
turns its hull to bring the target into the barrel's firing arc. The
minimap shows the minimum and maximum firing ranges in orange and the
vision radius in white. Only the AI can order artillery in this build.

![Two Volley mobile artillery vehicles from army 10 at tick 3,800](docs/volley.png)

The game also exercises defense and recovery. An interrupted repair can
leave a commander's shoulder in the path of a scout shot. A base alarm
can dispatch the reserve crew while the commander stays behind. Army 2
starts rebuilding its land factory at (88.5, 65.5) on tick 3,444. The
hangar starts a sixth engineer while that factory is 76% complete.

### Remaining March Front gaps

The successful lineups cover specific production choices, firing angles
and alarm timing. The [one-player Rush games](#what-happens-to-an-interrupted-build)
on seeds 157, 293, 333 and 571 passed in both mixed directions. Giving
the western seat to another native bot changes the battle. In those four
sixteen-bot games the stock server finished, but independent playback
diverged during base defense and production. Use the verified sixteen-bot
lineups above for regression tests.

Other seeds, arbitrary orders, wider artillery use and standard annihilation
games still need validation.

## Quarry economic victory with sixteen native AI players

Quarry uses Delta's 64 deposits. The first team to control at least
sixteen completed, living extractors wins. The map counts both teams
before making the decision. If both cross the line together, the higher
score wins and equal scores draw. There is no victory timer.

A separately built, unmodified engine server and headless replay client
are sufficient for this mode. The first two commands need no reference
installation. Supply `--server /path/to/server` for a non-default build.

```sh
python3 tools/bot_game.py --independent --map quarry
python3 tests/quarry.py
python3 tests/quarry.py --compare ../game
```

The suite plays and replays four complete 8v8 games. Each uses a single
native simulation with sixteen in-engine AI armies and no human command
sources. The optional comparison runs each game again with the installed
AI on a separate server. It verifies the two native catalogs separately,
then checks every gameplay checksum, score change and individual army
result. These are offline tests of economic victory. Delta's standard
elimination benchmark below remains a separate test.

| Seed | First army | Other armies | Sides | Final score | Decision tick |
| --- | --- | --- | --- | --- | --- |
| 91 | Adaptive | Rush | UEF vs Aeon | 15–18 | 898 |
| 127 | Easy | Rush | UEF vs Aeon | 15–18 | 898 |
| 311 | Rush | Adaptive | Aeon vs UEF | 17–14 | 898 |
| 841 | Easy | Easy | UEF vs Aeon | 8–16 | 902 |

The Easy commander places a third generator after its first factory
and before its first extractor. On a map with available deposits, the
first engineer also claims a pump site. The order matters even when a
different construction plan would produce the same final score.

## Standalone 8v8 AI opening

```sh
python3 tests/ai_openings.py
python3 tests/ai_openings.py --compare ../game
```

The first command needs only this project and the separately built native
`server` and `headless` targets. Use `--server /path/to/server` to select a
different server build. It starts two teams of eight bots on Delta, with one
Adaptive and fifteen Rush bots, alternating UEF and Aeon, seed 91. It
requires the server and replay to agree through tick 1,298. It verifies the
independent content fingerprint and native catalog at tick zero, then
checks a SHA-256 digest over every numbered gameplay checksum against the
measured reference baseline. The reference installation is optional.

The second command also runs the installed game on a separate server,
checks its own content and catalog, then compares the two traces tick by
tick. This is an offline, timed regression. No human command sources or
network links are involved. It complements the networked 14-bot test and
does not establish a full 16-bot elimination match. The tested opening
includes a spare engineer patrolling for resources, a scout firing on
a moving engineer and a second land factory starting a scout. At tick
1,299 two engineers choose patrols where the reference starts generators.

## Installed AI benchmarks

Both benchmarks require a local reference installation. They run the installed
army logic with the original engine executables. These are separate from
Basin Duel and do not demonstrate independent AI compatibility.

Build the native targets in your own engine checkout. Adjust the build path
as needed. Use `--reference /path/to/game` for a different installation.

```sh
cmake --build ../scfa-re/build/macos-clang-arm64-release --target headless server
python3 tools/reference_ai.py
python3 tools/reference_ai.py --personality adaptive --seed 127 --last 680
python3 tools/reference_ai.py --map scmp_008 --personality rush --seed 311 --last 680
python3 tools/bot_game.py --opening 680
python3 tools/bot_game.py --map scmp_001 --seed 127
python3 tools/bot_game.py
```

* `reference_ai.py` runs two networked command sources and two additional
  native bots. It verifies both wire captures through the requested tick,
  resimulates both recordings from each bot's perspective and compares
  every observation. Each bot must complete a building. The first three
  runs check the openings on SCMP_001 and SCMP_008.
* `bot_game.py` runs the dedicated server offline with AI armies only.
  The default Delta map uses sixteen start positions, four mass deposits
  per base and two teams of eight. The first army uses Adaptive and the
  other fifteen use Rush. A stock map selects a 1v1. You can change the
  seed, faction pair and personalities. The server produces the reference
  recording. A separate headless process resimulates it, checking every
  server digest and the order, tick and outcome of each result. A time
  limit fails the full test. Only the explicit `--opening` mode accepts
  an early stop. See `verified.json` in the printed run directory.
* The headless Lua hook in `interop/headless` leaves out D3D texture
  prefetch requests. Those requests otherwise interrupt the installed
  startup hook that loads AI plans. An unrelated user-interface warning
  about `GetPreference` in SessionInit remains. The offline server also
  uses `interop/finish` to signal game over when the installed script
  publishes victory or draw. Without that signal the server keeps
  simulating after the last result. Neither hook edits installed files.

For a regression against previously measured outcomes, run
`python3 tests/ai_games.py`. It checks the winning armies, length and
SHA-256 of the complete server digest file after replay verification.
Use `--map delta` for the 8v8 test alone. On the tested build, Delta
ended at tick 17,082 with all eight Aeon armies victorious. SCMP_001
ended at tick 15,545 with a UEF victory.
