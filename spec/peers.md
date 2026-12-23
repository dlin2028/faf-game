# Separate players

Two players on a trusted private IPv4 network can run one engine per computer.
One may select the installed custom profile while the other has only Switchyard.
Each computer owns its local player view, command source, engine, data and replay.
Do not transfer game files, replays or executables.

Make the two sides agree on the rules and launch settings before play.
Exchange native link setup information only with the invited host or guest.
Use the engine's native network path for all player actions.
Limit listening to an explicit private or loopback address.
Keep the browser and input socket local to each player.
No public matchmaking, relay or Internet-facing listener is in scope.

Use a human or a bot on either side. Use only that side's observation stream for the board.
A finished match requires a local replay consistent with live play on each machine,
no desync reports and both peers agreeing on all ticks, scores and outcome.
A disconnect or failed validation withholds the winner.
The test fixture starts two independent launchers on loopback.

## Installed skirmish on separate machines

Use the same trusted network, invitation, private input, replay and failure requirements for
[commander skirmishes](skirmish.md). Each side provides its own installation. West must load the
installed scenario startup. East must load the new startup in this repository. Run a duel or
a co-op game against the installed adaptive AI. Each participant may choose human input or
the automated commander order. Check launch settings, agree on the complete native catalog
identity and digest stream after each local playback, and verify the map script read at both
stages. Confirm army activity in the co-op replay. Never exchange game content or replays.
Each launcher may report only verified completion. The engine supplies no reliable winner field here.
