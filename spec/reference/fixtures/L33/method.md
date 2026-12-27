# L33. Identify a usable FAF 3840 lobby route

A live service match needs evidence of supported selection, lawful
access, actual game files and peer behavior. Test these separately.
Apply [L28](../L28/README.md) and the [FAF 3840 version rules](../../../changes/2026-12-26-faf-3840.md).
Keep the local game functional offline.

## Selection review on 27 December 2026

| Route | Source behavior | Missing evidence |
| --- | --- | --- |
| Ordinary Java client | [GameRunner](https://github.com/FAForever/downlords-faf-client/blob/d55d95554d920433701b4f55f0f8057f93b17871/src/main/java/com/faforever/client/game/GameRunner.java#L222-L325) validates a game path for host and join. Both use an update to [the latest featured mod](https://github.com/FAForever/downlords-faf-client/blob/d55d95554d920433701b4f55f0f8057f93b17871/src/main/java/com/faforever/client/featuredmod/FeaturedModService.java#L36-L49). | An approved standalone path that actually selects the replacement and version 3840. [Published revisions](https://github.com/FAForever/fa/releases) include 3841. A release list does not reveal the live server's choice. |
| Supplied wrapper | [The selector](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/tools/fafwrap/fafwrap.go#L38-L98) distinguishes FAF Develop from ordinary FAF. | A supported ordinary FAF 3840 selection. Forwarding to the original executable does not exercise this provider. |
| Native launcher | [Pre-match checks](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/data/scfa/modules/lua/ui/launcher/updates.lua#L528-L612) check current game files. [Mod admission](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/app/OnlineLauncher.cpp#L1397-L1427) depends on the resolved init. [Update paths](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/misc/GameFilesUpdate.cpp#L204-L226) normally begin two levels above that file. | An approved provider layout, version selection and complete compatible map without a download. The package uses a generic init at its root. Do not rename it to simulate admission or point the updater at a surrounding directory. |
| External adapter | The [local controller](../L30/findings.md) exercised two roles in automatic mode with an added original map on the replacement side. | Normal admission, real pairing, custom mode, stock-compatible independent content and both live state traces. |

The reviewed [custom assignment](https://github.com/FAForever/server/blob/6cceeca6d94f3abf44b99a95d716d6e3bdca4cdd/server/lobbyconnection.py#L1264-L1282)
has no ordinary historical revision selection in its
[options](https://github.com/FAForever/server/blob/6cceeca6d94f3abf44b99a95d716d6e3bdca4cdd/server/types.py#L23-L32).
These are findings about specific sources. They leave actual deployment
and any separately supported operator route unverified.

## Local negotiation control

Preserve the existing local adapter and LAN profiles as historical
controls. In a separately identified launcher allow a switch
`-NativeNegotiation` only with `-AdapterPort`. Use the same trusted
package, generic init, loopback bind, preferences, cache and recording
paths. Do not pass a version, a fix list or a feature override.

* Accept an integer port from 1 through 65535. In custom mode emit
  exactly `/gpgnet` and `127.0.0.1:<port>` as the mode arguments.
  Read mode zero from the actual `CreateLobby` event before reporting
  a custom room. Without that event only the launch plan is known.
* With `-AutoSeat 1` append `/players 2 /team 2 /startspot 1 /uef`.
  With `-AutoSeat 2` append `/players 2 /team 3 /startspot 2 /cybran`.
  Require mode one at the controller. Keep the old profile's exact
  arguments when the new switch is absent.
* Reject invalid ports, unknown seats and combinations with direct play,
  replay, local hosting, join, peer address, menu or map overrides.
  Verify exact `-ShowPlan` values at both bounds and both seats.
  Verify a real adapter event separately. Do not interpret a pair of
  scfa-re builds advertising private features as an ordinary mixed pair.
  Keep the strict mixed replay reader unchanged.

## Admission for a service comparison

Require an approved launch and an authorized unchanged peer, the normal
[account and installation checks](https://faforever.com/play), actual
service assignment, unchanged stock map on the peer and no original data
on the replacement. Capture both applications' identities and resolved
mounts. Require 3840 from the running rules, the default fixes and no
forced negotiation. Reject extra downloads, a private controller, a
different revision or a peer-side change as evidence of this route.

For each host direction apply the [typed control sequence](../L28/contract.md),
then require ordinary commands, all scheduled checks, matching live
outcomes, service results and both opposite-writer playbacks. Preserve
the first disagreement and every recording unchanged. If authorization,
identity, coverage or observation is missing, record the unexecuted or
inconclusive stage. Never substitute local success for a service result.
