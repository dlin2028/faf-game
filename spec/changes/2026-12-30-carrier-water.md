# T444 · Loss of a loaded aircraft

[T437](../reference/fixtures/T437/README.md) follows the rider.
Use the same controls with the position probe on its carrier.
Test the hypothesis that a landing or open action omitted on a
carrier changes its numeric water point. Compare the first
selector, surface side, draws and removal separately. A changed
event does not by itself establish a state mismatch.

## Inputs and sequence

Start with the T437 UAL0303 pickup and loss sequence on the
flat field. Keep the seed 9821, spawn coordinates, order at 10,
move at 100, carrier kill at 250 and cutoff at 500. Change the
carrier in both jobs together. Keep the first attempt, including
a failed pickup. Use generator 444, roles ordinary then probe,
ID `carrier-444-<carrier>-<earlier losses>-<a or p>`. Expand
each count below in order. Reject an unknown combination.

| Family | Carrier | Earlier scout losses |
| --- | --- | --- |
| carrierPilot | URA0104 | 9, 6 |
| carrierPilot | UEA0104 | 0, 1 |
| carrierReverse | UEA0104 | 2 through 16 |
| carrierLand | URA0104 | 0 through 16 except 6 and 9 |

The URA0104 pilot tests a lead from T437 at 265. Nine earlier
losses gave selector 27 under 19 on draw 12. Six gave 35 on
draw 14. Prove the recipient and call directly. For UEA0104
prioritize 32 under 6, 33 under 7, 37 under 25 and 38 under 26.
Keep other selections in the comparison. No predefined seat is
required for the UEA0104 trial. Verify actual cargo membership
at both checkpoints.

## Observation and assignment

Read the carrier's numeric points, callbacks, emitted projectiles
and offset results under the T437 observation protocol. Use
the carrier's own [parent table](../v2/attachments/controls.tsv)
with counts 59 for URA0104 and 76 for UEA0104. Keep the
passenger's own fold, body and seven scheduled control samples.
Require the original role's event sequence without the probes.
Leave random helper calls unattributed until a selector and read
at the same tick and draw establish a consumer. End the window
with the existing passenger observation. Later carrier activity
is outside this test.

Record the carrier clocks on each script tick with a live
carrier and immediately after the pose for every numeric read.
Use a zero serial for scheduled observations and positive
matching serials for calls. Each handle reports seconds, signed
rate and duration. Three dashes denote an unavailable handle.
Keep rate zero and endpoint holds. Screened controller order is

| Carrier | First handle | Second handle |
| --- | --- | --- |
| URA0104 | OpenAnim, group 192 | AnimManip, group 191 or 193 |
| UEA0104 | LandingAnimManip, group 120 | absent |

Use the V2 durations to distinguish the landing and takeoff
controllers. URA0104 descent replaces takeoff with group 191 at
rate 1.5. UEA0104 descent reverses group 120 and ascent resumes
it. Compare the previous scheduled sample and the call sample.
A loaded path alone establishes neither playback nor direction.

Compare each job through the inclusive cap against both readers,
keep the recorded report labels and compare ordered markers.
Check parent chains and binary32 position and direction at
the read. Count only actual water selectors as timer hits. For
each difference keep loads, owner, tick, serial, selected slot,
first unequal ancestor, controller phases and exact field. Distinguish
changed callback order, pose differences, and an ordinary replay
divergence. Preserve the earlier scenarios and digests.

## Pilot correction

The 16 timer selections on sim-98 give four unequal carrier
reads, three on URA0104 and one on UEA0104. The first URA0104
probe reads slot 27 under 19 at script tick 265. Use group 192
before 191. The first handle holds time 2 at duration 2. The
second advances at 1.5 and reports 2.25 seconds of duration
4.833333492279053. Take phase as binary32 multiplication by
the rounded binary32 quotient of frame intervals over duration.
The result is 67.49999237060547. The first UEA0104 probe reads
37 under 25 on the reversed group 120 at time zero.

Test the signed channels of 191 and 192 at 19, 23, 27, 35 and
37 and of 120 at 25 and 37. Validate the model, exact rest,
parent, duration, V2 channel digest and numeric name for each
input. Append the missing tracks in ascending slot order at
the end of the existing controllers, using the signed local
components in the matching timer table. Preserve all pre-existing
channels, geometry and other actions. Compare every selected
timer path under unchanged commands. No motion on the UEA0104
turret 39 or child 71 follows from these observations alone.
Keep passenger walk events distinct from carrier timer reads.

## Passenger turning before pickup

Both UEA0104 probes agree on the UAL0303 body, root and
controller clocks. Each differs on six passenger controls
at ticks 16 through 41 inclusive. At 16 there is no fold.
Group 89 on slots 4 and 5 directly under zero, 9 and 10
under 4 and 5 and 13 and 14 under 9 and 10 reproduces the
difference. The sampled positions and forward directions
fit a derived phase of (tick − 16) × 7.5 from ticks 16 to 29
on each reader using its own walk. This is a fit to observations.
The clock was not sampled. Do not extrapolate the rate or
write a tick-specific condition.

Use the six signed sequences in the group 89 walk tables
with the same V2 binding and rest checks as the carrier.
Replace the existing channels in place, keeping all other
tracks, the common root, fold and death controls. Use the
ordinary movement system to advance the clip. Compare each
affected tick through pickup, the unchanged URA0104 controls,
both ordinary jobs and both probes on each carrier. Keep this
intervention separate from the carrier pilot by testing the
same carrier layer with and without the six changes.

## Additional UEA0104 routes

The next 15 pairs exercise group 120 on 6 and 7 under 1, 32
under 6 and 33 under 7. The first pair selects 33 at tick 290.
The reference Y word is `413ac5be` and the sim-98 word is
`413ac5bc`. The side of the surface is unchanged. Include
these four measured channels with 25 and 37 in ascending slot
order. Check all positions and directions along the selected
routes. Keep slots 26 and 38 out until measured. A residual
from offline composition without an unequal live consumer
does not authorize a change to another path.

### Signed samples on group 120

Lug6 has a negative dot with the preceding rotation at zero-based
frames 30 and 36. Lug7 has one at 32. Preserve the signed values.
Use the [whole-channel check](2026-12-29-consumer-controls.md#rotation-signs)
on exactly these two tracks of `uea0104_atakeoff01.sca` for the
corrected edition. Hash 37 successive XYZ WXYZ keys as 1,036
little-endian bytes per track.

| Track | SHA-256 |
| --- | --- |
| Lug6 | `1cc56dad841ad2e51e5f73d720ed53da466dc8f0d38cef0ba7e86646705361cf` |
| Lug7 | `e5835d6ad368452f27b3d37691d7cb37913a76a6e161e14dc863e478f395c78e` |

Reject a missing channel or a changed component. A sign
change elsewhere still needs its own measured sequence.

### Additional landing and open paths

In `carrierLand`, the first sim-98 discrepancy for slot 34 is
at 298 with zero earlier losses. For slot 38 it is at 274 with
one earlier loss. The paths are 0/6/19/27/34 and 0/6/23/31/38.
The seven-loss job reads 39 through 1 at 281. The eight-loss
job reads 2 at 265. Include the separate path through 26 to
33 only if the live read or its parent also disagrees.

Repeat the pilot composition for both URA0104 groups. Merge
matching slots 19, 23 and 27 just once. Require identical
binding rows and channel samples on overlap. Include 31, 34
and 38 in both groups and qualify 1 and 2 even where a local
sample holds constant. Include 39 under 1 for 192 only. A
missing track in 191 leaves the underlying contribution.
Compare all measured actual reads in both directions and
the entire pilot again. Keep 17, 25 and 57 separate until
the live turret controller and its contribution are known.
