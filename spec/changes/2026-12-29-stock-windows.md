# T415 · Consecutive state differences on the new stock fields

Start with the untouched [T411 recordings](2026-12-29-stock-range.md)
and the sealed sim-96 package. Both original-input readers must
match their writers over each measured interval. Compare ordered
state rows directly by beat, recording extra and missing rows
separately from changed values. Compute maximal contiguous unequal
intervals. Keep check packets as a separate series. The earliest
difference may disappear before any check.

On S29 the first intervals are 7,040–7,041, 17,042–17,056 and
18,742–23,891. Check 17,050 fails in the second interval, with no
scheduled check in the first. On S05 the unequal suffix starts at
19,368 with check 19,400. The reader ends at 23,347 before the
reference end 24,219. Do not count later absent states or checks as
values returned by that reader.

## Diagnostic recipe

Use the [T387 prefix procedure](../reference/fixtures/T387/method.md).
Cut only private diagnostic copies at the event boundary of the
chosen advance. Verify the source hash, monotone unit advances,
prefix hash, engine identity and the actual installed mount order
before each playback. Require a positive in-range stop that is
the first unequal row after a matched one. Reproduce each arm's
own ordinary state and scheduled check streams through that stop.
Compare the full ordered entry stream and decoded actor fields
at each stop. Distinguish a new or absent entry, a changed field,
an order change and a difference confined to a transient event.
Preserve the number and order of random calls and any resulting
changes in counters separately from effects on entity creation.

Screen the actual simulation operation, actor, controller stage,
parent transforms and the signed consumer result with its read
time. For a floating-point branch, check the same computation on
both sides of its threshold. For a timer or event, check the
preceding skin and neighboring inputs. Retain unclassified causes
until directly observed. Test each isolated correction on the
same recording, then the combined package with ordinary readers.
Archive only screened measurements. A matching prefix never
substitutes for the entire recording.

## S29 boarding at completed beat 7040

Use the [slot requirement](../reference/fixtures/T415/url0107-249-boarding-inputs.tsv)
and [local signed samples](../reference/fixtures/T415/url0107-249-boarding-values.tsv)
for URL0107's AttachPoint. Group 249 supplies the walking contribution to
slot 11 under parent 0. Verify the model, binding, parent, rest, scale,
action path and channel digest against the V2 tables. Decode XYZ in model
units and WXYZ in binary32 word order. Broadcast singleton components to
all 21 samples. Reject any other length, nonfinite value or changed binding.
Replace an existing track in place or append the absent track after the
current generated bindings. Preserve the phase clock, all other channels,
the fold action and the model. Keep the ordinary interpolation and pose
composition, including the preceding moving skin when boarding interrupts
the walk. Do not force a constant anchor when switching actions.

At the last moving sample the [reconstructed phase](../reference/fixtures/T415/S29-7040-walk.tsv)
is `41876458`, between frames 16 and 17 at fraction `3f6c8b00`.
Root XYZ and all of slot 11 support this value. The clock was not read
directly. Use the observed root rotation, which differs slightly from
the isolated walk contribution on both arms.
The expected scaled local XYZ is `b17d052d 3f138b3d be011459`. In sim-96
the words are `b1988de3 3f138b3c be011459`. The held poses agree. The
single differing ordered entry at 7040 is on helper `3030008b` of rider
`00300084` boarding URA0107 at slot 30. Its expected Y is 22.223190307617188
world units. The candidate reads 22.22319221496582. Check for recovery at
7040 and 7041 and unchanged earlier states and reports on the same ordinary
recording. Record any later intervals even when this correction succeeds.

The [focused prefix](../reference/fixtures/T415/S29-7040-prefix.tsv)
reproduces each ordinary arm through 7040 with [one changed entry](../reference/fixtures/T415/S29-7040-entries.tsv).
Both random sources agree and each cursor is at 467.
Check the [two attachment solves](../reference/fixtures/T415/S29-7040-boarding.tsv)
in binary32. Compose the rider root onto its prior body and then
slot 11 onto that result. Convert the world point back through the
inverse body. Do not collapse the two operations. Body-relative Y must
be `3f0fcd80` for reference and `3f0fcd60` for sim-96. Resolve carrier
controls 0, 6, 30 in order. Compute orientation from the inverse
relative anchor and the carrier socket, rotate the negative anchor
displacement, add the socket position and only then normalize the
resulting orientation. Check every XYZ and WXYZ word on both solves.
At 7041 the current poses agree and the previous poses differ. Both
agree at 7042.

## S29 water impact at completed beat 18742

At the first sustained difference the URA0401 with key `00300109`
uses point 2 under root 0. The landing action is held at phase zero
with rate −1. Preserve root, scale `3e4ccccd` and the generated numeric
binding Lug2. Set slot 2 to the [measured local frame](../reference/fixtures/T415/ura0401-200-landing-inputs.tsv).
Recompute the inverse bind from this frame under the existing root.
Add the [group 200 contribution](../reference/fixtures/T415/ura0401-200-landing-values.tsv)
using the same signed decoder and order rules as group 249, for 171
frames. Validate the slot, name, parent, scale, clip duration and
sample digest before emission. Preserve all other paths, including
the death action. A positive group 197 load alone does not establish
a contribution at the read.

The expected position at the water decision has Y 19.874277114868164
for water at 17.5. Sim-96 yields 17.467323303222656, changing the branch
from above water to shallow and the wait word from `3f1eb834` to
`3f5d793a`. Reference and installed cursors are 95 and 92 respectively.
Of 4,966 ordered entries, 10 keys differ, first at row 2553 on
`5ff00016`. Isolate the model and its landing channel on the unchanged
recording, verify both reads and report any surviving or new intervals.
Check the subsequent clock, scheduled reports and timed outcomes. An
earlier transient interval does not cancel the test at 18742.

Use the [reproduced prefix](../reference/fixtures/T415/S29-18742-prefix.tsv)
and [ordered keys](../reference/fixtures/T415/S29-18742-entries.tsv)
to check the first unequal frame. At 18742 the
[local contributions](../reference/fixtures/T415/S29-18742-controls.tsv)
place the rest origin at the required height. The landing action changes
its orientation. Require all seven words on the [world transforms](../reference/fixtures/T415/S29-18742-impact.tsv)
in both current and previous poses. The held phase is also visible
at 18744. Neither inspection showed an active death contribution.
[Water calculations](../reference/fixtures/T415/S29-18742-water.tsv)
show the two offsets and scales agree. The cursors summarize the
whole update and do not count draws made solely by that effect.

## S05 water impact at completed beat 19368

XSA0304 entity `00500179` reads Right_Projectile, slot 4 under
0. Use the local [V2 controls](../v2/attachments/controls.tsv) row
`40e1aa54 3ff18978 bfdc5447 3f3504f5 3f3504f1 00000000 00000000`.
Check the generated name, slot and parent. Retain the root, recompute
only the changed inverse bind under that root and keep all siblings
unchanged for the isolated test. Apply `3da3d70a` to XYZ and preserve
WXYZ. No action read was recorded. Do not introduce a new clip.

Nine ordered keys differ out of 3,881, first at row 375. The expected
Y is 17.820518493652344. The sim-96 value of 17.308135986328125 puts the
point just below the water surface at 17.5. Check above versus shallow,
wait word `3f498323` versus `3f527444` and whole-update cursors 419
versus 422. Check that the isolated model is actually read and compare
the complete S05 recording, including all live rows, missing packets,
timed events and the natural end. Identify any later failing selection.

## S29 launches at completed beat 17042

The [launch controls](../reference/fixtures/T415/url0402-265-launch-inputs.tsv)
belong to URL0402 actor `00300143`, under the unchanged root 0.
The three births `1030001b`, `1030001d` and `1030001f` use slots
26, 29 and 28 respectively. Only rows 453–455 of 6,341 differ.
Position agrees and orientation differs by one or two binary32 steps.
The two random cursors agree at 267.

Retain the model. Append [group 265](../reference/fixtures/T415/url0402-265-launch-values.tsv)
channels 26, 28 and 29 in ascending numeric order to the activation
action. Validate the names, parents, 131 frames, scale `3d947ae1`,
rest and channel digests. Preserve the sampled signed components in
XYZ WXYZ order, including constant runs. Apply the normal rest-relative
composition even when a key equals the rest pose. Omitting this
operation can change the final rotation.

The controller has rate +1, time 0.6000000238418579 seconds, phase 18
and all 44 controls enabled. Compare against the preceding skin at
phase 15 for the births. Verify the three recorded outputs on both
arms, the 15 live states from 17042 through 17056 and the report at
17050. Preserve all other channels on the isolated run. Expand the
route only on observed use.

## Extended S39 discharge at completed beat 31701

The [longer recording](2026-12-29-extended-stock.md) runs through
31803. Sim-96 agrees through 31700. Rows 1626 and 1627 of 2,550
are the first unequal entries, keys `5020002e` and `50200030`.
Both preceding points agree. Random state agrees at cursor 398.
All 637 computed checks agree on the two arms even though 12
live states differ through 31712. The source omits report 31800.

Apply the [seven UAL0401 bindings](../reference/fixtures/T415/ual0401-94-death-inputs.tsv)
and [signed keys](../reference/fixtures/T415/ual0401-94-death-values.tsv)
to the verified group 94 death action. Validate 179 frames, seconds
word `40bdddde` and the measured model, rest, scale and selector
for each binding. Use the same component decoder as group 249.
Replace an existing channel in place and append missing channels
in slot order, 0, 2, 6, 9, 12, 13, 22. Do not add a channel to
20. Preserve the model, walk, activation and all other channels.

At rate +1 and time 0.1 seconds, check phase 3. Resolve the right
arm at 0, 2, 9, 13, 22 and the left at 0, 2, 6, 12, 20. Match
the exact preceding and current poses at the point of use. Compare
all 31,804 live states, all checks, ordered result events, end and
counters on the complete unmodified recording.

For the [four skin times](../reference/fixtures/T415/S39-31701-controls.tsv),
distinguish the isolated death delta at phases 3 and 9 from the
final observed local transforms. Slots 6, 9, 12 and 13 also have
controller contributions. Use the sampled local values for that
stage. The preceding skins have no independently established death
key. Validate every intermediate composition and each [consumed
point](../reference/fixtures/T415/S39-31701-points.tsv). Preserve
the XYZ of the final point. For entity rotation, square W, X, Y
and Z separately, add in that order, take the square root, take
its reciprocal and multiply each component by that reciprocal.
Round to binary32 after each operation. [Sixteen staged checks](../reference/fixtures/T415/S39-31701-normalization.tsv)
cover both arms on each provider. Thirteen raw rotations would
otherwise differ from the corresponding entity rotation.

### Fourth S29 launch

The [slot 27 birth](../reference/fixtures/T415/S29-17042-slot27-birth.tsv)
at ordinal 448 identifies entity `1030000e`. Require the preceding
phase 15 result for this birth and the current phase 18 result
for its slot. Both providers already agree on the entity and live
forward vector. Leave the independent constant slot without an
activation channel.

## S51 sinking during a land unit's death

At completed beat 14727 the preceding body and random state still
agree, with cursor 444. Of 6,016 entries the first unequal entry
is ordinal 137, entity `00000089`, UEL0303. Entry 2955 follows at
an offset of +0.6 Y. The active group 162 at rate 1.122933 and
time 1.0106397 s has phase 10.106396675109863. Evaluate the
[measured root](../reference/fixtures/T415/uel0303-162-death-inputs.tsv)
with the [signed sequence](../reference/fixtures/T415/uel0303-162-death-values.tsv).
Validate 35 frames, seconds word `4059999a`, scale `3f333333`,
root parent -1 and binding UEL0303. Repeat singleton components
and expand counted runs before digest comparison. Replace only
the group 162 root in place. Preserve the model, other actions,
fractional clock, native sinking, water and random behavior. Test
the isolated path against the unchanged recording and compare the
next unequal state, scheduled checks and every timed result.

The [eight local measurements](../reference/fixtures/T415/S51-14727-controls.tsv)
use the held fold group 164 with rate -1 and phase zero, then group
162. At beat 14726 the reconstructed phase is 8.983464241027832.
Require exact local and world results. For the [alignment stage](../reference/fixtures/T415/S51-14727-impact.tsv)
use the preceding world position of slot 0 relative to the preceding
body, with helper `10000125`. Check the predicted body XYZ, the
observed body rotation and the second entity's +0.6 Y displacement.
Keep any residual rotation error of the predicted solver explicit.

A second sinking UEL0303, `0000008f`, uses group 163 at phase
8.02337. Its [root](../reference/fixtures/T415/uel0303-163-death-inputs.tsv)
has a separate [signed sequence](../reference/fixtures/T415/uel0303-163-death-values.tsv).
Apply the same conversion with 20 frames and seconds word `3ff33333`.
Evaluate both in a separate diagnostic so the first change can
be measured independently. Do not infer the effect of one action
from the other's output.

The [second eight controls](../reference/fixtures/T415/S51-14727-second-controls.tsv)
include phase 8.023370742797852 at 14727. [The next alignment](../reference/fixtures/T415/S51-14727-second-impact.tsv)
uses helper `10000128`. Its initial frame is reconstructed from
the preceding root world position and body orientation. Compare
the result to the prior skin saved at 14729. Require reference XYZ
words `4407f379 417026fb 443dd5e5` for 14728. Keep this inference
distinct from a directly sampled helper.

For the linked entity use the observed body's X and Z and add
binary32 0.6 to Y. Apply the same final WXYZ normalization as at
S39. On both arms of group 162 at 14729 the reciprocal is
1.0000001192092896. It is exactly one for the other six samples.
This calculation covers the linked entity after alignment and
does not resolve the helper's earlier rotation residual.

## S29 aircraft and sinking helper at 19449

The [landing-only run](../reference/fixtures/T415/S29-19449-prefix.tsv)
first exposes another [unequal entry](../reference/fixtures/T415/S29-19449-entries.tsv)
at ordinal 1198 of 3762. Both [read receipts](../reference/fixtures/T415/S29-19449-receipts.tsv)
have one aircraft read, no aircraft action, 15 helper reads and random
cursor 396. The [link](../reference/fixtures/T415/S29-19449-links.tsv)
uses slot 1 of helper `103003f2` and slot 0 of URA0302 `30300078`.
Use the same reference rotation as [T410 docking](2026-12-29-staging-approach.md#ura0302-root-correction).
Keep the other slots and the independent surface unchanged.

For all [six poses](../reference/fixtures/T415/S29-19449-poses.tsv),
compose the helper slot under the previous helper body. Compose the
aircraft root under its previous body, then express it relative to
that body by composing with the inverse body. Preserve binary32
rounding at both stages. Solve for the child body using the target
and relative slot as for S29 boarding, including final quaternion
normalization. Compare signed XYZ, WXYZ and forward through 19451.
Verify an isolated landing plus root run as well as the full
combination. Keep the original shorter failures at 7040 and 17042
in scope for the two-change test.

### Binary32 solver order

Given target WXYZ `w,x,y,z` and relative anchor WXYZ `a,b,c,d`,
add the products left to right after rounding every multiplication
and addition. The W row uses `wa, xb, yc, zd`. X uses `-yd, -wb, xa, zc`.
Cycle X, Y, Z and b, c, d together for the Y and Z rows. These
terms are ordered for inverse attachment. Keep the ordinary V2
composition order for building the target and relative poses.
Compare the rotation before and after normalization. This rule
reproduces the four earlier rider solves and all six aircraft
solves. The S51 helper estimates still have rotation residuals.

## S05 second water loop

The [isolated slot 4 run](../reference/fixtures/T415/S05-19378-prefix.tsv)
matches through beat 19377. Beat 19378 changes 11 of 3866
[entries](../reference/fixtures/T415/S05-19378-entries.tsv) starting
at ordinal 365. At loop 0.6 use slot 1, Left_Exhaust, under parent
0 of the same XSA0304. Apply its [unscaled rest](../reference/fixtures/T415/S05-19378-controls.tsv)
with scale `3da3d70a`. Keep the earlier slot 4 change. Preserve
the other four slots. No water read of 2 or 5 is established.

Use the [preceding skin](../reference/fixtures/T415/S05-19378-impact.tsv)
from 19377. The [water choice](../reference/fixtures/T415/S05-19378-water.tsv)
uses Y 17.458372116088867 in shallow water, wait `3f53a7ff` and
cursor 371. The slot 4 intervention alone gives Y 17.590038299560547
above the surface, wait `3f6eed3c` and cursor 372. Keep the engine's
water comparison and random draws unchanged. Repeat the full
recording and check both natural end and each subsequent state.

## S39 second interval · Contact with a wreck

The seven-channel diagnostic clears the 12 original states and adds
three isolated differences at beats 31716, 31745 and 31761. At
31716 the candidate adds a deletion of UEB1303 wreck `2ff000f7`
at ordinal 2224. Reference has 2,232 entries and the candidate
2,233. Both muzzle entities from 31701 are already gone.

With the corrected root, the left footfall is about (46.560,
18.313,203.622) in the diagnostic instead of (46.124,18.594,200.673).
The wreck is near (46.5,18.236,204.5). Test the [two measured
leg paths](../reference/fixtures/T415/ual0401-94-feet-inputs.tsv)
and [signed death channels](../reference/fixtures/T415/ual0401-94-feet-values.tsv)
together with the original seven. Bind numeric 11 and 14 to the
existing Left_Foot and Right_Foot names. Check 0,1,4,11,19 and
0,3,10,14,24 before crediting collision coverage. Preserve the
independent mesh, ordinary walking and collision code. A change
in wreck timing alone cannot establish which foot hit the wreck.
Require agreement on all 31,804 states, including 31761, and all
computed checks before crediting this correction.

Check the [135 local poses](../reference/fixtures/T415/S39-31716-stages.tsv)
and [30 world readings](../reference/fixtures/T415/S39-31716-feet.tsv)
against the clock for each skin. Apply contact damage at the watched
footfall point, radius one, amount 3500, type ExperimentalFootfall,
friendly damage disabled. Preserve engine and FAF handling. Compare
distance from the observed point to the prior wreck center. The
[seven-channel case](../reference/fixtures/T415/S39-31716-prefix.tsv)
crosses from 1.0466 to 0.8831 there. The [first deletion](../reference/fixtures/T415/S39-31716-entries.tsv),
[retained wreck](../reference/fixtures/T415/S39-31716-wreck.tsv)
and [lane counts](../reference/fixtures/T415/S39-31716-lanes.tsv)
are independent observations. The actual callback and the 31745
entity key were not sampled.

## S51 second interval · Leg contact with water at 14749

The two root corrections agree through 14748. At loop 0.9 a
numeric timer reads the previous skin of UEL0303 `0000008f`.
Slot 14 is under 0,1,4,10. Preserve the root corrections and use
the [fold bindings](../reference/fixtures/T415/uel0303-164-leg-inputs.tsv)
and [fold keys](../reference/fixtures/T415/uel0303-164-leg-values.tsv)
before the [death02 bindings](../reference/fixtures/T415/uel0303-163-leg-inputs.tsv)
and [death02 keys](../reference/fixtures/T415/uel0303-163-leg-values.tsv).
Keep generated names LegR_B01 through LegR_B04. Require 56 fold
frames over duration word `3feaaaab`. Apply all four channels at
the actual held phases, 0 for the fold and 19 for death02. Scale
each translation once. Keep the model and off-route channels intact.

The previous world Y must be 15.365837097167969 against surface
15, above, wait `3f6dc37e` and cursor 79. Root changes alone produce
14.913956642150879, shallow, wait `3f663d00` and cursor 76 with the
same underlying random words. Compare the full recording with both
groups, including the first scheduled check at 14750 and the first
subsequent difference. Treat any changed earlier operation as a
regression until measured.

## UEL0303 additional live timer reads

The [saved timers](../reference/fixtures/T415/S51-extra-timers.tsv)
also select 9 on `00000089` and 8 on `0000008f` at loop 0.3.
The [integrated observations](../reference/fixtures/T415/S51-extra-timer-locals.tsv)
and [projected heights](../reference/fixtures/T415/S51-extra-timer-projections.tsv)
support beats 14724 and 14725 when the pre-sink body is held
constant. These times are reconstructed. The later loop on the
first unit also reads 3. Wait values agree in this scope.

Use the additional signed paths for [162](../reference/fixtures/T415/uel0303-162-timer-inputs.tsv)
at 3 and 9 and [163](../reference/fixtures/T415/uel0303-163-timer-inputs.tsv)
at 3 and 8. Apply the same ordered [162 keys](../reference/fixtures/T415/uel0303-162-timer-values.tsv)
and [163 keys](../reference/fixtures/T415/uel0303-163-timer-values.tsv)
conversion on both. Preserve the held fold already measured on
these paths. Check the pose difference separately from a demonstrated
change in the simulation.

## S51 at 25789

The S51 crop with the right leg path agrees through 25788.
The same first divergence recurs on the extended ordinary reader
with the other corrections. URL0306 entity `002001b6` has a
model read and no animation read. At loop 0.6 the timer selects
slot 8. The preceding skin at 25788 gives Y 14.965303421020508
in the reference and 15.221625328063965 in the prior correction.
Surface 15 puts the two on different branches. Check the wait words
`3f3f51c2` and `3f32a11e` and generator cursors 152 and 138.

Isolate [URL0306 slot 8](../v2/attachments/controls.tsv) under
0. Preserve numeric label Lug8, scale `3dcccccd` and unscaled
local XYZ then WXYZ `bf97c8d5 a72f3610 c01be98e 34800005 b4a88856 3f800000 34e88858`.
Reject any change in slot, parent, scale, label or model identity.
Reuse the signed rest writer. Check the additional 12 changed
keys and missing creation, then score the unmodified replay
again. Test other observed timer paths separately.

## URL0306 carrier controls

The [static pilot](2026-12-29-static-carriage.md) confirms the
candidate differs on numeric slot 2 at tick 5, then later on timer
slots 4 and 9 even with slot 8 fixed. The reference exposes the
12-slot path on each of 883 live observation ticks across the two
probes. Use the preceding body at 33 through 40 and the current
body at 41. At 278 with one scout, 9 crosses from 11.985713958740234
to 12.305079460144043. The following selections occur two ticks apart.

For all observed differing controls 2–9 and 11, use the T424
signed rest inputs. Parent 2, 3, 4 and 11 under 1, and 5, 6, 7
under 2, 3, 4 respectively. Keep 8 and 9 under 0. Preserve labels
Lug plus numeric index. Do not rename 0, 1 or 10, change mesh
geometry, apply a passenger action or change the engine timing.
Accept only the complete revised hierarchy or a supported historical
layout. Recheck observed selections and holds at both prelude counts
and on the separate expansion.
