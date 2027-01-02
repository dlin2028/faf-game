# T764 · Combat between the Player and the original 32-bit peer

Test whether a single ordinary ground Move leads to a complete game
with an idle opponent. Play once with the Player as North hosting,
then once as South joining. Use a fresh session and seed per run.
This local measurement has one issuing seat. Keep it separate from
two issuing seats, an ordinary lobby match and automatic delivery.

## Setup and controls

Use [T688](2027-01-01-local-orders.md) with its [private executable
and input identities](../reference/fixtures/T688/inputs.tsv).
Replace only the Player manifest row with the [sim-132 row](../reference/fixtures/T746/inputs.tsv).
Verify the complete manifest and actual mounts before the run. Keep
the settings, two independent map sources for Syrtis Plateau, source
order, ordinary controller, native recordings and safeguards from T688.
Keep the mixed-pair options without an explicit fix selection. Record
what each reader actually exposes. Never borrow that selection from
the two 64-bit seats in [T757](2027-01-02-syrtis-combat.md).

Run locally with the isolated preferences, logs and caches, endpoint,
ownership, desktop and resource checks. No sign-in, public service,
installer, focus change, global input or input to the 32-bit seat.
Use normal speed. Set a 9,000-beat watchdog for the long crossing.
Allow up to 1,500 seconds for desktop startup and play. Reaching
either limit, a forced exit, a missing result or a rejected guard
fails the run. The Player uses T757's frame-based exit after game
over. Wait for both reported army results, game end and score before
requesting ordinary closure of the peer.

## One order

Use the T757 Player selection sequence and ground click toward the
other spawn. Apply the camera to the point for the active seat.

| Player | Moving entity | Requested XYZ | Idle defender XZ |
| --- | ---: | --- | --- |
| North, host | 0 | 821, 36.9453125, 384 | 834.5, 378.5 |
| South, guest | 1048576 | 203, 36.9453125, 640 | 189.5, 645.5 |

The screened destinations are each about 14.58 world units from
the other spawn. The axis step along each expanded firing corridor
is at most 0.015625. A horizontal error up to three units still
leaves the estimated destination in both commanders' 1–22 range.
Test the actual route, arrival, damage and outcome independently.
Terrain and distance alone cannot show the units fought.

## Comparison

Add a separate one-seat mixed combat comparison. Verify the typed
T688 headers, no explicit fix option, both source identities and
authority, native command equality, startup assignments, all unit
advances, both reporters in schedule and ordered callbacks. Use
the independently measured positive terminal beat below 9,000.
Require one ground Move from the Player's own commander before end,
within three horizontal units of its assigned point. Reject reversed
seats, wrong entities, extra orders, self-destruction, missed sites,
missing reports and late commands. Leave T688 and T757 unchanged
for their existing profiles.

Require four clean replays per game, one from each writer on each
headless provider. Compare every live state, view, check and ordered
event, result by army and terminal beat. Compare the tail separately.
Match ordered results from both desktop observers to the clean reads
without assuming who won. Check both untouched recording identities
before and after playback. On diagnostic replays use [T757's observation
format](../reference/fixtures/T757/observe.lua) and compare to the clean
streams first. T757 stops at 6,000. In the diagnostic copy alone,
replace its single loop bound `GetGameTick() < 6000` with
`GetGameTick() <= 9000` to cover the longest permitted game.
Keep the entire two-entity sequence through end plus one
including absence. Use the Move count for the stationary window of both
commanders. Measure movement and approach for the issuing commander,
the idle commander's actual displacement, first decrease in health,
subsequent decreases and any loss or disappearance of each. Do not
invent a second move or derive the cause of a health change. Require
damage to each after the advance and at least one observed commander
loss for a combat pass. Missing samples or a change from the probe are
separate failures. Preserve the first unequal operation where available.

After both games try each unconverted file on the opposite desktop
with the matching local setup. Use the T760 closure and identity rules
with the longer time budget. Keep x86's unobserved beats, checks and
selected fixes explicitly unavailable. Keep service exchange open.
