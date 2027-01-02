# T757 · Two local orders through combat on Syrtis Plateau

Test the [T746 two-seat setup](2027-01-01-two-issuing-seats.md)
without a finishing command. Keep the same FAF 3840 launch settings,
installed sim-132 Player, x64 original-data control, ordered mounts,
native writers and loopback controller. This checks ordinary movement,
target acquisition, combat, result delivery and replay locally. It
cannot qualify ordinary service hosting, joining or map delivery.

## Placement

Use the same generated field, seed selection by the host, factions,
start slots, controls and 1280 × 800 viewport. After the in-game UI
loads, wait 10,500 ms on Player and 8,600 ms on the other desktop.
Use the T746 initial drag selection and wait 1,400 ms. Centre the local
camera on the indicated world point, looking down with pitch 1.55 and
distance 40. Allow 700 ms to settle. Move the pointer to (640, 400),
wait 250 ms and right-click once. Record the mouse world position
where available. Use the recorded native Move target for measurement.

| Seat | Source | Commander | Requested X, Y, Z in world units |
| --- | ---: | --- | --- |
| North, host | 0 | UEF | 516, 36.921875, 557 |
| South, guest | 1 | Cybran | 530, 36.953125, 557 |

A specification reviewer measured a level patch spanning X 513–533
and Z 547–567. Heights ranged from 36.875 to 36.96875 with no adjacent
axis step over 0.015625. The sites are 14 units apart, inside both
guns' 1–22 range. Accept at most three world units of horizontal click
error per seat. Even the largest permitted errors leave a separation
of 8–20. Clearance and path lengths are predictions. Verify the actual
approach, interaction and outcome separately.

## Command checks

Add a separate `syrtis-combat` producer. Use the same launch header,
ordered sources, roster, authority, five explicit fixes, native framing,
unit advances and two reports per scheduled beat as `syrtis-launch`.
Require a separately measured positive integer end strictly below 6,000,
an identified Player role and two-seat scope. Retain exactly one
ordinary ground Move from each owning source before the end. Report
the exact native XYZ, entity, source, identifier, prior advances and
offset. Require the assigned site for each source. Reject swaps,
non-finite coordinates, late or extra orders, self-destruction,
missing or unequal checks and unequal command bytes. Keep the T746
requirement for its deliberate finish. Neither profile can admit the
other's test recording. A valid command pair alone says nothing about
the observed cause of death.

## Completion and verification

1. Follow T746's process, storage, accessibility and endpoint guards.
   Keep the normal speed and check period. Do not use UI automation
   outside the launched processes. The camera, pointer and game-over
   query belong to the local UI. Never alter the simulation, grant
   resources, place units or issue an attack or finishing command.
   Poll for delivered game over and allow at least three seconds for
   score before ordinary exit. Require independent end and score
   receipts and normal exits. The 6,000-beat live guard and wall-clock
   watchdogs reject stalled sessions. They cannot establish an end.
2. Test Player hosting and joining. For each direction collect a
   logged live pair and an ordinary repeat without per-beat logging.
   Preserve aborted attempts. Compare each game internally using its
   own seed and inputs. Record the first difference by stage and beat
   if present. Distinguish a guard rejection from a simulation difference.
3. Preserve each untouched file and its identity before and after.
   Run each on both headless providers and on the opposite desktop.
   Compare all live, terminal and later states separately, every
   scheduled report, ordered Sync, end beat and army result timings.
   Compare complete ordered desktop beat files where recorded. Require
   both live observers and both reciprocal playbacks to report the
   same outcome. Do not predict the winner from the Player role.
4. Use separate diagnostic playback for unrounded unit positions,
   health, first movement, first damage and disappearance. Compare
   diagnostic results between providers and check against clean runs
   before attributing motion and loss to the game. Distinguish script
   observations from completed beats and measured health loss from
   projectile attribution. If the two units never engage, preserve
   that case and measure the first failed step before revising inputs.
   Keep private logs, binaries, generated files and raw game data out
   of the published evidence.

## Pilot boundary

The first host pilot reached score on both desktops. Both local event
streams reported South **defeat -10** followed by North **defeat -10**.
Preserve the two separate results and their order. Do not infer a
winner or replace them with a draw. Require a matching result for
each army in the ordered replay data. Check both loss events against
the diagnostic health samples. A single defeat and victory remain
possible in a different game.

The pilot's exit command attempted to read an unset UI timer variable.
The strict environment rejected that access. Both windows required
forced closure after ordinary close requests went unanswered. Keep
this attempt outside all passing match totals. Its sealed recordings
can still be checked separately for completeness and used to test the
reader or measure the approach. Label these reads as diagnostics even
if complete. Do not infer a clean exit from them. Use fresh trials,
profiles and recordings for qualification. Require an actual
completion message from the UI or test driver, distinct from a log
line echoing an unevaluated command.

## Revised local exit control

Arm one UI coroutine after each live click. For replay, wait for the
game UI to link before arming it. Yield a UI frame at a time until
the delivered game-over flag becomes true. Set a local deadline three
seconds later using elapsed process time. Continue yielding UI frames
until that deadline, then emit the completion mark and request ordinary
exit. Neither clock depends on a further simulation tick. Verify the
actual mark, score receipt and process exit separately.

Use the short [T746 m51 recording](../reference/fixtures/T746/recordings.tsv)
on the opposite desktop as a control for this change before another
live attempt. Keep this control outside combat results. Preserve the
original pilot inputs. Keep the same guards, mount checks and recording
identities throughout.

## Observation format

Run [the observer](../reference/fixtures/T757/observe.lua) on a fresh
diagnostic playback mount following [T688](../reference/fixtures/T688/README.md).
Retain the repeated raw inputs privately and compare the separate clean
and diagnostic measurements first. Filter only the observer's own
`M757|` messages. After the prefix, use pipe-separated script tick,
entity and unit ID followed by world XYZ, quaternion WXYZ, health
and a dead flag (0 or 1). The quaternion is reordered from the Lua
XYZW value. A missing entity uses the literal `absent` instead of the
unit ID and has no further fields. Keep script ticks 1 through end
plus one, in ascending order with North before South. An absent
entity cannot reappear. Require finite binary32 measurements.

For each commander take the twelve script ticks before the native
Move's prior-advance count and that count as the stationary window.
Measure the first changed horizontal position thereafter and the first
closest position to the ordered XZ. Require a strictly closer approach
and at least one decrease in health after movement on each side.
Count decreases by comparing adjacent ticks. Measure the first loss
of all health or death flag and the first absent sample separately.
Require one or both losses and check the army outcomes independently.
Do not infer the weapon, attacker or damage mechanism from health alone.

Keep the ordered trace digest across the four diagnostic reads. Report
numeric observations at the measured events and the timestamp of
each outcome separately. For stored binary32 values use eight lowercase
hexadecimal digits in most significant byte order. Exercise missing
samples, wrong owners, reversed quaternion components, uncommanded
displacement, a stationary commander, no damage and no loss.
