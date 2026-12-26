# faf-game

A private Windows x64 game-data provider for **scfa-re**. Play skirmishes on 54 new Atlas maps and seven smaller Relay maps. The engine runs the simulation, draws the game, hosts the native lobby and records matches. The launcher lets you choose starting positions, teams, factions, AI opponents and game rules.

**Mixed play with an unmodified vanilla client is still blocked.** The vanilla host assigned slot 2 to the [experimental guest](spec/reference/fixtures/L15/findings.md). The guest showed its own player, an empty host slot and no map. The playable build supports same-build LAN. All 54 independent fields differ from stock at the initial simulation state. Public matchmaking, replay interchange with vanilla and distribution clearance remain open.

![The field atlas showing Kestrel Reach with eight numbered starting positions](docs/field-atlas.png)

## Start a match

If you have a private installation, open `Maps.cmd` in that folder. The default build places it in `out\faf-game`. Choose a field, leave **Local skirmish** selected and use **Quick play**. For a direct two-player start, open `Play.cmd` for Relay Plain.

For more control, choose **Custom skirmish**. Pick **You** in a starting row, add one or more opponents, and check the colors and numbers against the preview. On Evening Locks the top row is start 8. The printed numbers identify positions on the field. Use the other tabs for victory, unit limits, sharing and AI settings. A blank seed lets the engine choose.

![Custom skirmish with the player at start four on Evening Locks](docs/skirmish.png)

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

[Same-build loopback tests](spec/reference/fixtures/L04/observations.md) reached a game result and reopened both recordings. [Two separately reconstructed installations](spec/reference/fixtures/L07/observations.md) also completed a match and read each other's recordings. These tests used one computer. The mixed-client [peer-list tests](spec/reference/fixtures/L09/findings.md) established transport connectivity in both directions without a shared match.

### Watch a recording

Choose **Recordings** in the atlas. The list reads local session headers when opened. Select an entry, verify the source and confirm trust before watching. The build label describes the launch manifest. It cannot tell you whether a recording is complete. Sessions from the direct launcher and older builds can show an unknown build. The picture below uses synthetic sessions for all three labels.

![Local recordings browser with a map preview and a confirmation checkbox](docs/recordings.png)

Keep the original build for important recordings. Find session logs and native files under `%LOCALAPPDATA%\faf-game\runs`. Use `.\Play.ps1 -Replay 'C:\path\to\game.scfareplay'` for a trusted local file. See [recording inspection](docs/reader.md) for offline diagnostics. The [vanilla playback trials](spec/reference/fixtures/L05/findings.md) failed even for a recording naming an installed map. In the opposite direction the [scfa-re reader](spec/reference/fixtures/L05/reverse.md) stopped before the first beat of an original recording. A [diagnostic](spec/reference/fixtures/L08/findings.md) accounted for all records without playing them.

## Build from source

The commands below run from the directory containing this README. Use Node.js 24 or newer and PowerShell on Windows. The [dependency list](spec/reference/runtime-inputs.tsv) identifies the exact permitted inputs for the recipe. It expects the pinned x64 engine output in `..\scfa-re\build\clang-x64-release\src` and nine pinned FAF 3840 packages in `..\faf\gamedata`. Override those locations with `-EngineBin` and `-FafData` as needed. Use the dependencies only where authorized.

```powershell
.\build.ps1
.\build.ps1 -Verify
.\out\faf-game\Maps.cmd
```

The build creates a new folder and includes the dependencies. No original installation, original map, registry lookup for a game path or download is required to supply the generated provider. Keep the installation together. To keep an existing build, pass the same fresh `-Output` path to build and verification. Verification against the current source is deliberately strict. Use the installed `Play.ps1 -Check` for an older folder.

## What the evidence covers

| Question | Current evidence |
| --- | --- |
| Can someone implement from the spec alone? | [A separate implementation](spec/reproduction/README.md) regenerated all 6,276 provider files for sim-24 byte for byte. It used the documented engine and nine FAF packages to run two matches and exchange four recordings with the regular installation. The handoff still lacks the behavior needed for full vanilla compatibility. |
| Do the new maps work locally? | [Short trials](spec/atlas/trials/README.md) cover every Atlas field at capacity and in a duel. In the [sim-26 series](spec/reference/fixtures/T52/findings.md) all 54 games reached a winner. Their same-build readers matched all 277 army results. Nine recordings missed the strict report-count test. |
| Can these replace stock maps in a live match? | No. The 54 alternatives have distinct identifiers and layouts. All 54 differ in initial state. Even private controls using the same field still expose unit and simulation differences. |
| Does a complete local replay establish cross-play? | No. [Tests on the same recording](spec/reference/fixtures/T46/matches/README.md) show that even versions of this provider can disagree. The [per-army check](spec/reference/fixtures/T51/findings.md) verifies reported outcomes independently. |
| Is the package cleared for distribution? | No release approval has been established. The engine, companion libraries, nine rules and asset archives and the provider each need a provenance and terms review. |

Start with the [frozen specification](spec/SPEC.md) and the [supplements](spec/UPDATES.md). The [provenance record](spec/reference/rights.md) explains the US and California review questions and the limits of the shared-workspace procedure. [NOTICE](NOTICE.md) explains the private assembly. No service credentials, installation media or original game files belong in this repository.

## License

The original source code, documentation and original designs in this repository are licensed under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`). They come without warranty.

Third-party software and game material retain their own terms. This license grants no rights to the original game, scfa-re, FAF, their assets, names or trademarks. The repository contains no assembled game. See the [provenance record](spec/reference/rights.md) before building or sharing a package.
