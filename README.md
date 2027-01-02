# faf-game

A Windows x64 real-time strategy game built on scfa-re. [FAF 3840 is the sole compatibility target](spec/GOAL.md). Use the field atlas to set up a skirmish, host a private match or watch a recording.

## Project status

| Goal | Status | Evidence and remaining gaps |
| --- | --- | --- |
| Use scfa-re | **Working** | The [native engine](spec/reference/desktop.md) runs the simulation, renderer, lobby and replay system. |
| Play without the original installation | **Local evidence** | The [standalone build](spec/reference/assembly.md) uses scfa-re and nine FAF packages. Both sim-132 installations [wrote three Neroxis AI games and matched all twelve playbacks](spec/reference/fixtures/T782/README.md). A separate [isolation check](spec/reference/fixtures/T586/README.md) could open three retail locations. Clean host verification remains open. |
| Rebuild from the specification alone | **Partial** | Separate [sim-132 builds](spec/reproduction/sim-132.md) reproduced all 6,370 generated files. The [relocated seven-map installations](spec/reference/fixtures/T744/README.md) matched on all 6,652 shared files, including 191 external inputs. Full isolation remains open. |
| Play and exchange replays on Neroxis maps | **Seven local maps** | [Both sim-132 readers](spec/reference/fixtures/T744/README.md) matched 68 playbacks across 17 AI inputs with two to sixteen seats. [Player](spec/reference/fixtures/T756/README.md) and [reference](spec/reference/fixtures/T795/README.md) repeats add eight reads for Teams and Six. Older incomplete files remain excluded. Shared script faults and service delivery remain open. [Atlas](spec/atlas/trials/README.md) remains available locally. |
| Cover factions, AI, player counts and settings | **Tested locally** | [265 short tests](spec/reference/fixtures/T66/findings.md) passed across four factions, 12 AI personalities, one to eight seats and 33 settings. On sim-34 a [build location error](spec/reference/fixtures/T127/findings.md) affected 192 of 256 Ferryman Steps starts in a separate six-seat study. |
| Host and join between faf-game clients | **Working on one PC** | Two [sim-108 Player installations](spec/reference/fixtures/T512/README.md) each hosted and joined a custom match through a private controller. The two games and all four desktop playbacks matched through game end. [Earlier trials](spec/reference/fixtures/L33/findings.md) covered automatic seating. A two-computer test remains open. |
| Host and join through the FAF 3840 lobby | **Service unverified** | The Player hosted and joined an original 32-bit peer locally. Both roles recorded [Move and Stop](spec/reference/fixtures/T762/README.md), [automatic combat](spec/reference/fixtures/T764/README.md) and [orders to hold and restore fire](spec/reference/fixtures/T766/README.md). All six combat games reached score. The private controller and locally prepared Neroxis map leave public FAF 3840 admission and normal map delivery open. |
| Match every simulation outcome | **Partial** | [Sim-132](spec/reference/fixtures/T706/README.md) matched live state in 2,180 recordings. [Strict playback](spec/reference/fixtures/T706/shutdown.md) passed on 32. Thirteen lacked reports. [Separate repeat pairs](spec/reference/fixtures/T798/README.md) matched all 222 scheduled checks. One original probe differs at 2,949 leg positions. [Sight tests on 40 structures](spec/reference/fixtures/T802/README.md) bring measured coverage to 2,766 of 6,133 operations. XRL0302 has a shared activation error. |
| Replay a match on the same build | **Partial** | The [Player and Independent readers](spec/reference/fixtures/T513/README.md) agreed on both Arsenic Ford recordings, 12 Silence Ridge files and the new Relay Plain skirmish. The sim-32 skirmish diverged at beat 62 on sim-108. Keep the installation that wrote each recording. |
| Exchange replays with FAF 3840 | **Partial** | Each application played both files written by the other in the [two local games with commands from both sides](spec/reference/fixtures/T770/README.md). Both reached the same results and score. The 32-bit desktop also read the Player’s [unlogged combat recordings](spec/reference/fixtures/T760/README.md). Exact x86 states and [service exchange](spec/changes/2026-12-31-java-replay.md) remain open. |
| Distribute the assembled game | **Unresolved** | The [US and California rights checklist](spec/reference/rights.md) lists third-party permissions that still need review. |

![An Aeon commander lands on Solstice Spit at the start of a four-player skirmish](docs/commander-landing.png)

## Start a match

For a local game, use the [local launcher build](#build-from-source) below. Open `Maps.cmd` in that folder. Choose a field, leave **Local skirmish** selected and use **Quick play**. For a direct two-player start, open `Play.cmd` for Relay Plain.

The local launcher skips the online front end and creates a private profile for each session. It leaves network access unchanged. The [earlier launcher](spec/reference/fixtures/L35/findings.md) opened the online page during skirmish startup even with telemetry and automatic sign-in disabled.

If the window stays open after the final score, try minimizing it and closing it from the taskbar. In [two completed local games](spec/reference/fixtures/L41/findings.md), a close request while minimized let both the game and launcher exit cleanly. Earlier close requests at the score screen [left both sessions running](spec/reference/fixtures/L40/findings.md). The native replays reproduced the results and all 48 checks. In each comparison, 18 of 153 statistics differed from the live game. A [separate check](spec/reference/fixtures/L42/findings.md) found the same pattern in the desktop’s outgoing statistics.

![The field atlas showing Kestrel Reach with eight numbered starting positions](docs/field-atlas.png)

For more control, choose **Custom skirmish**. Pick **You** in a starting row and add one or more opponents. Match the colored numbers to the map preview to see where each player starts. Use the other tabs for victory, unit limits, sharing and AI settings. A blank seed lets the engine choose.

![Custom skirmish on Solstice Spit with the player at start 1 and three AI opponents](docs/skirmish.png)

The field picker uses Windows desktop PowerShell or PowerShell 7 with WPF and requires that local scripts can run. The direct launcher uses the native client. The client uses Direct3D 12. This development build runs without audio.

### From PowerShell

In the installation folder, the following commands show the inventory, start a quick game and start a custom three-player game. Run each separately.

```powershell
.\Play.ps1 -Check
.\Play.ps1 -Map relay_plain -Faction 1
.\Play.ps1 -Map relay_ember_terraces -Roster 'human:1:2,-,adaptive:3:3,rush:4:3' -Rules 'UnitCap=250,Score=yes' -Seed 34177
```

The roster follows scenario order. Each entry names a player or AI, faction number and team, separated by colons. A dash closes a seat. Team 1 is free-for-all. Teams 2 through 9 are fixed groups. In the example the player at the first start faces two teammates. Append `-ShowPlan` to inspect a launch without starting the engine. See [the settings contract](spec/changes/2026-12-26-custom-skirmish.md).

### Play another instance of this build

Start with identical installations on a private network. In the field atlas select **Host on LAN** on the first instance and **Join on LAN** on the second. Each player chooses their own interface. Give the guest the host's address and port. Use a free UDP port above 1023 other than the discovery port 15000. For two local instances use `127.0.0.1` throughout. Dismiss the lobby changelog with Escape, check the selected map, ready the guest and launch from the host.

A host and a guest can also start in separate PowerShell windows on the same machine.

```powershell
.\Play.ps1 -HostPort 16337 -Map relay_plain -PlayerName North
```

```powershell
.\Play.ps1 -JoinPort 16337 -PeerAddress 127.0.0.1 -PlayerName South
```

### Watch a recording

Choose **Recordings** in the atlas. The list reads local session headers when opened. Select an entry, verify the source and confirm trust before watching. The build label describes the launch manifest. It cannot tell you whether a recording is complete. Sessions from the direct launcher and older builds can show an unknown build. The picture below uses synthetic sessions for all three labels.

![Local recordings browser with a map preview and a confirmation checkbox](docs/recordings.png)

Keep the original build for important recordings. Find session logs and native files under `%LOCALAPPDATA%\faf-game\runs`. Use `.\Play.ps1 -Replay 'C:\path\to\game.scfareplay'` for a trusted local file. See [recording inspection](docs/reader.md) for offline diagnostics.

If you have two installations, you can [compare a trusted recording across builds](docs/reader.md#compare-one-recording-across-builds) before choosing which one to keep. The command runs both simulations headlessly. It reports the first differing state and check, any missing reports, and the result for each army. A stopped recording can leave the outcome unknown.

## Build from source

The commands below run from the directory containing this README. Use Node.js 24 or newer and PowerShell on Windows. The [dependency list](spec/reference/runtime-inputs.tsv) identifies the exact permitted inputs for the recipe. It expects the pinned x64 engine output in `..\scfa-re\build\clang-x64-release\src` and nine pinned FAF 3840 packages in `..\faf\gamedata`. Override those locations with `-EngineBin` and `-FafData` as needed. Use the dependencies only where authorized.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  .\Install-Play.ps1 -Output '.\out\Player Build'
  & '.\out\Player Build\Maps.cmd'
}
```

[Install-Play.ps1](Install-Play.ps1) builds and verifies the selected play edition before opening the map browser. It prints the edition and installation path. Choose a new folder for each install. If you change the path above, change both lines. Keep the whole folder together when moving it. From inside the installed folder, run `.\Play.ps1 -Check` to verify it again.

### Reproduce a historical build

Run `.\build.ps1` with no options to reproduce sim-32 in `out\faf-game`. Use `.\build.ps1 -Verify` to check it. For a different edition, use the same edition, launcher and output options for both commands. The [sim-108 Player profile](spec/changes/2026-12-31-player-negotiation.md) uses local defaults for skirmishes and negotiates multiplayer features with a private adapter. To reproduce the installer’s build directly, use `-Edition sim-108 -PlayerLauncher`. The historical Local profile changes only `Play.ps1` and `Play.cmd`. For private adapter tests, use `-NativeLauncher` with `-Edition sim-34`, `-Edition sim-36`, `-Edition sim-37`, `-Edition sim-38`, `-Edition sim-39`, `-Edition sim-40`, `-Edition sim-41`, `-Edition sim-42`, `-Edition sim-43`, `-Edition sim-44`, `-Edition sim-45`, `-Edition sim-46`, `-Edition sim-47`, `-Edition sim-48`, `-Edition sim-49`, `-Edition sim-50`, `-Edition sim-51`, `-Edition sim-52`, `-Edition sim-53`, `-Edition sim-54`, `-Edition sim-55`, `-Edition sim-56`, `-Edition sim-57`, `-Edition sim-58`, `-Edition sim-59`, `-Edition sim-60`, `-Edition sim-61`, `-Edition sim-62`, `-Edition sim-63`, `-Edition sim-64`, `-Edition sim-65`, `-Edition sim-66`, `-Edition sim-67`, `-Edition sim-68`, `-Edition sim-69`, `-Edition sim-70`, `-Edition sim-71`, `-Edition sim-72`, `-Edition sim-73`, `-Edition sim-74`, `-Edition sim-75`, `-Edition sim-76`, `-Edition sim-77`, `-Edition sim-78`, `-Edition sim-79`, `-Edition sim-80`, `-Edition sim-81`, `-Edition sim-82`, `-Edition sim-83`, `-Edition sim-84`, `-Edition sim-85` or `-Edition sim-86` for both build and verification. See [native negotiation](spec/changes/2026-12-27-launcher.md) and the [sim-36 profile](spec/changes/2026-12-27-native-36.md).

The [sim-89 candidate](spec/reproduction/sim-89.md) corrects waterline tests, rider release, engineer aim and target points. It matches 700 of 701 named weapon paths. Use `-Edition sim-89` for both build and verification with a fresh output folder. Keep prior installations for their own recordings. The [opponent series](spec/reproduction/sim-89.md#longer-runs) matched all 229 settings and AI recordings. T03 requires a private stock map. Stock maps are excluded from the installation. Some panels lack visible movement.

The [sim-34 candidate](spec/reproduction/sim-34.md) adds seven measured attachment names to the [sim-33 desktop build](spec/reproduction/sim-33.md). Its [full-capacity tests](spec/reference/fixtures/T111/findings.md) found a winner change. Keep the build that created each recording. For a historical-launcher sim-34 build use the same pinned inputs and a fresh destination.

```powershell
node tools/package.mjs --edition sim-34 build out/sim-34 ../scfa-re/build/clang-x64-release/src ../faf/gamedata
node tools/package.mjs --edition sim-34 verify out/sim-34
```

For ongoing work, start with the [project handoff](spec/STATE.md). See the [FAF 3840 specification](spec/FAF3840.md), [base contracts](spec/SPEC.md), [supplements](spec/UPDATES.md) and [private build notice](NOTICE.md) for the implementation contracts, evidence and limitations.

## License

The original source code, documentation and original designs in this repository are licensed under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`). They come without warranty.

Third-party software and game material retain their own terms. This license grants no rights to the original game, scfa-re, FAF, their assets, names or trademarks. The repository contains no assembled game. See the [provenance record](spec/reference/rights.md) before building or sharing a package.
