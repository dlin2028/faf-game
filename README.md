# faf-game

Two players can run separate [scfa-re](https://github.com/Draiget/scfa-re) simulations, issue orders from a browser and check both recordings against the live game. This project has two playable configurations.

| Game | West loads | East loads | What you can play |
| --- | --- | --- | --- |
| [Switchyard](spec/arena.md) | Installed simulation with Switchyard rules, or standalone | Standalone, or installed with Switchyard rules | Two browser seats, one player against a bot, two bots, or separate players on a trusted LAN |
| [Commander skirmish](spec/skirmish.md) | Installed simulation, map and map script | Installed simulation and map with an independent map startup | Commander duels and co-op against the installed adaptive AI on SCMP_001, locally or on a trusted LAN |

**Standalone data cannot yet replace the installed game in a stock match.** The catalogs differ at beat zero. Both players must choose the same game. The skirmish requires licensed game data on both sides. Switchyard works without any installed game files.

## Build on Apple silicon

Use Python 3.9 or later, a browser, CMake, Ninja on the search path and the [engine build prerequisites](https://github.com/Draiget/scfa-re/tree/3b137b2cb3253e84542a7d537c760cb0808627fb#macos-apple-silicon). These commands start in this repository. Use a separate engine checkout at `../scfa-re`, revision `3b137b2cb3253e84542a7d537c760cb0808627fb`. Use the same revision and compiler for both players.

```sh
(
  cd ../scfa-re &&
  cmake --preset macos-clang-arm64-release -B build/local-live \
    -DSCFA_HEADLESS_LIVE=ON -DCMAKE_EXPORT_COMPILE_COMMANDS=ON &&
  cmake --build build/local-live --target headless --parallel
)
python3 tools/build.py --build ../scfa-re/build/local-live
```

The engine pins Apple Clang 17.0.0. The [local verification](spec/verification.md) used Apple Clang 21.0.0 with `-DSCFA_MACOS_ALLOW_UNPINNED_TOOLCHAIN=ON` added to the configure command. That run covers one Mac and toolchain.

The second command links a private `.local/yard-headless` against the engine build. The [input adapter](spec/sources/input.md) forwards moves through the native command source and leaves the network thread up for another 250 ms at shutdown. Build locally. Keep the executable on the machine where you built it.

## Play Switchyard

```sh
python3 tools/play.py --mode solo
```

Select a runner with **1**, **2** or **3**. Click a destination or press **A**, **B** or **C** to send it to a station. Each second you earn one charge for each station where you have more runners. Ties give no charge. The game ends when someone reaches 60 or time runs out at tick 1500. The browser waits for verification before declaring a result.

Use `--mode duel` for two local browser seats or `--mode bots` for an automated match. Each browser link controls one seat. Use `--no-open` to print the URLs without opening tabs. The match starts immediately.

To use the installed simulation for West, point the generator at a local game directory containing `gamedata`. It writes a private overlay and never edits the installation. Use a new output directory after moving the installation or changing the game files. The first command is a one-time setup.

```sh
python3 tools/installed.py --install ../game --out .local/installed
python3 tools/play.py --west .local/installed/init.lua --mode duel
```

Change `--west` to `--east` to swap profiles. Omit the option on a standalone seat. Each installed seat still runs the new map, runner and scoring rules.

### Two computers

Build locally on each computer. Choose a trusted private IPv4 network. For example, if West has the address `192.168.1.20` and prepared the installed overlay, run this on West.

```sh
python3 tools/lan.py --host 192.168.1.20 --init .local/installed/init.lua
```

Give the printed one-use invite privately to East. On East, substitute the whole invite including the address and port.

```sh
python3 tools/lan.py --join 'PASTE_INVITE_HERE'
```

Use `--bot` on either computer for an automated seat. Use the same pace on both. The invitation authenticates setup messages. Traffic is unencrypted. Keep it on a trusted network and keep seat URLs private. Each peer checks its own recording before comparing results. [Separate-player tests](spec/peers.md) used loopback and two independent builds on one Mac. A physical LAN is untested.

## Play the installed skirmish

For two local seats, supply both installation paths explicitly. They can point at the same local files. East uses [the new startup](adapter/populate.lua) and West keeps its installed map script. The controller supports movement of your starting commander. Weapons and the AI run in the installed simulation. Construction, economy controls and the original game interface are outside this controller.

```sh
python3 tools/skirmish.py --west-install ../game --east-install ../game \
  --east-populate adapter/populate.lua --coop --mode duel
```

Use `--mode solo` for an automated teammate or `--mode bots` to run the whole match automatically. Omit `--coop` for a duel. The automated pilots issue a rendezvous order. The co-op opponent is the installed adaptive AI. The experimental `--allies` option adds an adaptive AI to each team and can produce long matches and large captures. A stopped game fails verification.

Click the plot to move, or use the X and Z fields. Use **4×** or **12×** to follow the commander in a crowd. For co-op the prefilled destinations take both commanders toward the opposing base. Click **Move commander** on each board to engage. The board reports verified completion once both replays agree. The installed rules do not supply a reliable winner to the controller.

### Commander skirmish on two computers

Use the same private network and invitation precautions as Switchyard. Each computer needs the new launcher and its own licensed local game data. The host uses the installed map script. The joining player uses the new map startup automatically. On West, replace the example address with the local private IPv4 address.

```sh
python3 tools/skirmish_lan.py --install ../game --host 192.168.1.20 --coop
```

On East, use the complete invite printed by West.

```sh
python3 tools/skirmish_lan.py --install ../game --join 'PASTE_INVITE_HERE' --coop
```

For a duel, omit `--coop` on both computers. To automate a seat, add `--bot` on that computer. Use the same `--pace` value on both computers.

## Check a build

```sh
python3 -IB tools/check_data.py
SWITCHYARD_INSTALL="$PWD/../game" python3 -B -m unittest discover -s tests -v
python3 tools/matrix.py --install ../game --pace 10
```

The two installed LAN match tests require `SWITCHYARD_INSTALL`. Without it they are skipped. The matrix requires both executables. It checks the standalone game, both mixed assignments with bots, both assignments with scheduled orders through the unmodified engine, and a private one-sided speed change that must trigger a real desync. The scheduled cases still use Switchyard rules. The program exits unsuccessfully if a peer times out, evidence is missing or the mismatch goes undetected.

A separate diagnostic tracks the **open catalog mismatch**. It uses the installed catalog on a private test copy of the yard with an available mobile unit. The other seat uses the standalone runner. It currently exits 1, with the first difference at beat 0. A stopped 81-beat comparison is only an opening test.

```sh
python3 -B -m tests.compare_opening --install ../game
```

Runs print their private directory under `.local/runs`. Keep logs, browser URLs, profiles, recordings and builds private. See the [verification record](spec/verification.md), [source boundaries and legal review](spec/independence.md), [source notes](spec/sources) and [package check](spec/packaging.md). The old project remains in Git history.
