# T570 · Interception during damage and transfer

Run two ordinary/probe pairs on the T559 flat Actor Lab map with
seed 9821, FAF 3840, pinned scfa-re, two human slots and commanders
on hold fire. Preserve the [strategic controls](2026-12-31-strategic-production.md),
[interruption cases](2026-12-31-silo-factions.md) and
[transfer tests](2026-12-31-power-wrecks.md). Compare T570 against
the installed sim-115. This concerns S4 in a local harness.

## Strategic

Keep the T559 interception lineup, creation order at tick 5,
funding, manual build at 12, pause at 40, release of production
at 65 and 500 mass top-ups at each 100 through 3,000. At 3,100
set both fire states to 2 in order and command the nuke from
UEB2305 against (196,16,94). Observe its slots 0 and 5 and all
five UEB4302 slots. Injure the defender at tick 3,260 and kill
it at 3,295. Compare through beat 3,450.

## Tactical

At tick 5 create these land actors in order at world Y 16,
with identity orientation. Hold fire except on UEB4201.

| Actor | Army | X | Z | Observed slots | Injury | Lethal |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| UEB2108 | 2 | 112 | 8 | 0–7 | 350 | 412 |
| UEB4201 | 1 | 118 | 128 | 0,1,3,4,5 | | |
| UEB3101 | 1 | 96 | 102 | | | |
| UEB1301 | 1 | 112 | 136 | | | |
| UEB4302 | 1 | 64 | 84 | 0–4 | 10 | 15 |

Supply only the attacking army with the initial T559 deposit
before creating its launcher. Turn off automatic production
and stop existing jobs on UEB2108 and UEB4302. At 12 issue
one manual tactical build on UEB2108. Allow 2,400 work at 80,
250 mass and 3,600 energy. No grant, pause or subsequent deposit.
At 340 enable the launcher and issue one tactical ground order
against (112,16,136). UEB4201 fires automatically. Test the
T224 prediction of launch at 375 and return beginning at 406.
Compare through 560. Timing predictions require confirmation.

## Both arms

Sample living actors in spawn order before processing orders.
Use T564 Normal damage from the other commander at the victim's
position, first floor(0.6 × maximum HP), then current HP + 1.
Record attack ownership and amount, immediate result, status
one tick later, first disappearance and a local census two ticks
before cap. Keep unchanged orders, stock, economy and impact
timing across arms. Stop the script at cap minus one.

Probe each requested route while alive from spawn through 55
and from two ticks before attack. Sample the full path again
at projectile creation. Preserve unpack and construction clocks
during movement, rest and interruption. Track every projectile
through birth, first follow, contact and loss even after owner
death. Keep Lua XYZW and recorded WXYZ distinct. Sample XYZ
and forward direction at each queried numeric slot. For each
injured site observe damage callbacks, named and numeric position
requests, visibility, Floatation checks and real emitter requests
without issuing extra calls to the game logic. Preserve absent
and special selectors. At transfer include source, destination,
copy flag, result and numeric poses before and after and for two
more ticks. Do not count a sampling poll as an actual request.
List observations unavailable before callbacks are installed.

Preserve all actor IDs, projectile and wreck IDs, tick, ordering,
field and inputs at the first difference. Verify matching commands,
native samples, every live state and ordered marker, and neutral
pairs. Keep differences confined to probes separate from ordinary
state failures. Require an explicit measurement for any change
to a delivered model or action.
