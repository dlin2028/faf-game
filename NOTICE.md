# faf-game

This is an independent, experimental data provider for a private scfa-re and FAF 3840 installation. It has no official affiliation or endorsement. The game window, rules and existing menus come from the supplied dependencies. The new local maps have their own identifiers. The standalone package includes 54 independent Atlas fields and seven Relay fields. The 54 alternatives differ from the original maps at initialization. FAF 3840 is the only compatibility target. An early local test desynchronized. Two later matches with an installed FAF 3840 peer finished using a test controller and an extra map. Host, join and replay exchange through the ordinary FAF lobby remain unverified. The generated provider has no audio.

## What the private build contains

The manifest identifies the exact source, revision, byte length and SHA-256 of each file. Paths under `bin/` are operator-supplied scfa-re runtime inputs, including its companion and libraries. Paths under `packages/` are the nine operator-supplied FAF packages. The mount, launcher, new graphics, local maps and new prop definition are separate provider inputs. No original installation or reference test archive is a runtime input.

The build makes a private working copy of these dependencies on the operator's computer. The project grants no rights to third-party files, trademarks or services. Preserve the providers' license terms and notices. Review the matching source, build scripts, third-party notices and any source-offer obligations before any distribution. Distribution clearance has not been established. Keep the assembled folder private.

Consult the [scfa-re legal notice](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/LEGAL.md) and [FAF project requirements](https://github.com/FAForever/fa). Online services can have separate account and ownership requirements. This provider makes no changes to admission checks. Do not advertise a replacement scenario as a stock map.

## Play locally

Double-click `Maps.cmd` to browse the 61 fields and set up a local match. Choose **Custom skirmish** to pick the starting positions, factions, teams, opponents and settings. **Quick play** lets the game fill seats automatically. The picker needs a PowerShell host that permits local scripts. Double-click `Play.cmd` to start Relay Plain directly.

Use LAN with another copy of this build on a private network. Choose **Host on LAN** on one computer and **Join on LAN** on the other. Each player selects the address of their own network interface. The guest also needs the host address and port. For two instances on one computer use the loopback address in all three boxes. Dismiss the lobby changelog with Escape. This route has been tested on one computer.

## Record and verify

Find recordings in the field atlas or at `%LOCALAPPDATA%\faf-game\runs`. The game uses a new session folder with separate preferences. Play only files you trust. A build ID records the manifest present at launch. It does not authenticate a recording, check its commands or show that the game finished. Recordings can diverge across builds.

In a PowerShell window in this folder, use `.\Play.ps1 -Check` to verify installed files and list the maps, `.\Play.ps1 -Map relay_plain` for a direct start, or `.\Play.ps1 -Replay <file>` for a trusted local recording. Keep the full folder together. The cache, logs and your local recordings stay outside the package except for the engine's optional `bin/scfa_diag.log`.
