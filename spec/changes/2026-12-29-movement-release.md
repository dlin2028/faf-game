# Movement, release and waterline controls after sim-89

FAF 3840. Keep the sim-89 dependency inventory, units, generated geometry,
models, clip paths and provider ordering. Preserve the other editions.
This change concerns simulation reads from existing slots. Use the same
model on every shared path. Keep scale-specific observations distinct.
Use [V2](../v2/README.md) for phase, unit and controller conventions.

## Movement and effects

Use T291 paths to map each key to the installed model. The actor ID and the
first roster ID on that path may differ. Apply both positive name tables at
zero-based slot, including the eight XSL0104 parents for the retained walk.
Preserve case, especially the XRB0304 root. Require each former label,
one target per slot and no duplicate or competing name. Keep negative
queries absent, including the UEA0107 rear legs, URA0104 explosion names
and XSL0301 barrels. Preserve existing socket aliases and control masks.
For the name transfers keep each parent, local frame, inverse bind,
vertex and face unchanged. The seven separate parent corrections below
also change local frames and inverse binds.

Transfer the two T291 generated action tables by path, track index and
former name. Link to the same model slot under its new name. Preserve
track order. Check groups against the roster and action inventory.
Keep group 415 in its current provider, including its eight parent
channels. The four foot channels without a personal track inherit their
parents' motion. Do not assign them independent keys. Keep the 12 comparison
rows for the retained group. Verify positive and negative declarations,
actual reads and generated channel resolution independently. A successful
name lookup alone does not establish a correct transform or firing event.

The four S39 movement lookups in T290 and T291 are the first causal test.
A missing lookup interrupts script execution before normal movement
controls can start. Check the entire ordinary stream after restoring just
those labels, including the first mismatched state, scheduled checks,
results and warnings. Keep the earlier action timings. Test missing names,
a partial transfer and a duplicate. Do not supply fallback sockets.

## Fold, death and takeoff

Use the signed T291 through T293 controls on reached action groups. Apply
each clip's transfers before replacing samples. For channels on unnamed
slots, take the post-transfer installed label at the numeric slot. Do not
infer a new name. The air transport measurements supply an additional 65
channels on 16 already loaded actions. Match by path and slot, including
the nine riders' weapon parents, even when the actor using the action
differs from the first roster entry. Retain the URL0107 correction already
present in sim-89. Reject incompatible overlaps. An action with no verified
load is outside this change.

Join each action to its reference model, scale, parent and channel digest
in V2.2. Preserve its exact frame count and positive duration in seconds.
Decode each lane as big-endian hexadecimal binary32 words. A solitary
word is constant. Otherwise expand comma-separated words and optional
positive run lengths to exactly the frame count. Check finite values,
unit rotations and the SHA-256 of consecutive little-endian XYZ WXYZ
samples. Reject reordered slots, duplicate labels or keys, missing or
extra samples, nonfinite values, unverified changes of sign and altered
clocks. Keep the measured quaternion signs, including signed zero. Replace
existing channels in place. Append missing channels in increasing slot
order. Use the existing reader for fractional sampling, parent composition
and controller order. Scale the local translation once. Keep the same
action activation, pausing and termination rules.

At S39 the first submerged test on URL0106 reads the root during the third
advance of ADeath02. It does not read the last saved pose of that tick.
The later pass selects slot 4 on 0,1,4. Evaluate held AFold01 at frame 0
before the death contribution clamped at 14. Exchanging only parent 1
while retaining the root changes Y from 418c02e7 to 418bbaa4. Both
children tested give the same branch for a fixed parent. Require the
branch at height 17.5 and compare the draw cursor, complete generator
state and resulting live stream. Keep all three absent URL0107 death
channels absent. Never adjust terrain, chance or tick handling to fit
a saved comparison.

## Retained aircraft and commander paths

T295 observes the ATakeOff controller on the retained URA0107.
At state 6094 on SCMP_039 use group 196 on slots 0, 6, 8, 14 and 20,
with all 36 mask entries enabled. The rate, time in seconds and phase
are 3f800000, 40955555 and 430c0000. Restore the measured channels on
existing labels without adding any slot, changing the retained package
or deriving a landing track from takeoff. Use the separate T295
landing readings for group 195 at 4,467 and 4,479. Both remain above
the measured surface. Restore the landing tracks on the same 22 named
slots. Verify the absence of the other 14 tracks on both actions. At surface Y 18.21875 the reference slot
is above. Check the previously submerged slot, the branch, the cursor
and the next scheduled check. Verify exact and absent channels separately.

Use the T291 ancestor rows and their V2.2 signed local frames on UEL0001
18 and 28, URL0001 8, 11 and 19 and XSL0001 15 and 23. Recompute inverse
binds through each new parent in slot order. Keep independent geometry,
other parents and earlier controls, especially XSL0001 11 and 20.
Restore group 241 and 405 walk channels along with their changed parents.
Preserve the URL0001 MLG mask on 19 only. UEL0001 18 and 28 inherit
motion in all three actions. Keep those personal tracks absent.
Test the same inputs on OPE3001 and XRO4001 at their own scales.
Treat static gains and inferred mask coverage separately from live
consumer observations. Keep all earlier masks and gameplay code.

## Verification

Compare with an independent encoding of the altered frames and unmodified
surfaces. Retain historical negative tests and signed hemisphere checks.
Verify all 59 clean air transport cases, with the 23 landing comparisons
separate. Compare the measured near-release poses and actual launches in
their own observer runs. Preserve T03 and T07 and the four ordinary T114
recordings. Run the short combat, transport and AI cases, the entire
54-recording T246 regression and all available longer natural games.
Separate cutoff runs, complete games, unmatched native reports, extra
shutdown rows and missing coverage. A private map run cannot establish
standalone map rights, a public lobby game or a general replay guarantee.

## S37 targeting and S38 debris

T298 reports synchronized earlier body poses on S37. The
OverCharge task on commander 00100000 selects UEB2303 0000000f.
The route request starts at 5893. At 5894 the reference has 15
nodes and branch 110,170. The candidate has 16 with branch 109,170.
Compare commanded point 42f17acd 4194e28c 43384c5b. Model scale
3eb33333. Apply V2.2 controls for slot 5 alone first. Repeat on
both slots 4 and 5. Keep root 0 unchanged. Check target selection,
the next scheduled check at 5900 and the later visible change at 5913.
An agreement in a saved pose at 5900 cannot prove the preceding
route calculations agree.

T299 reports S38 state 4462 with two new debris rows. Use URB1104
slots 0 and 1, exact signed local transformations and direct parents
from V2.2. Restore the root orientation 3f3504f3 bf3504f3 0 0.
Apply scale once on local translations. Do not change the geometry,
debris definitions, aim rules, navigator, engine, map or seed.
Check existing registered slots, names and count. Recompute inverse
binds in parent order. Reject inconsistent model, mapped slot or
provider, missing rows, altered skeleton outside the branch or
unexpected byte changes. Check the first divergence, subsequent
checks and outcome on the same recordings.

## Ship actions first seen on stock fields

Extend the action screen with confirmed T289 access to existing
groups 171, 172, 173 and 444. Verify against the recording identity,
reader and ordered field mounts. Keep T254 as the historical load
inventory. No new installation inputs. Preserve the 18-slot UES0103
model in its earlier provider. For generated XSS0202 keep Lug8 and
Lug9, and the two already measured actions 445 and 446. Use the
same signed local recipe on the new T300 and T301 controls.

On S51 at state 10797, UES0103 Back_Wake slot 14 follows the root
of A001. It has no personal track on this action. Apply the root at
phase 24 (0.4 seconds) before composing wake and body. The surface
at 15 sees height 416f8ec7 below, previously 41707916 above.
The later phase 30 in the saved clock cannot reproduce this value.
The nearby XSS0103 with 13 slots cannot own the read. Keep its
verified 13 channels unchanged.

On S19 at state 10064 the same model selects Projectile03 slot 16
during ADeath01 group 172. Use the retained read at phase 3, then
check the later saved local frames at phases 9 and 12. The reference
height exceeds 17.5. The prior lowered origin triggered three
extra draws. Test the root contribution separately from slot 16.
Verify all selectable slots on ADeath02 group 173 and XSS0202
ADeath01 group 444 when loaded. Count these as observed loads unless
there is a direct event. Verify the whole recording after the
first corrected branch, including end and all army results.

## Remaining passenger folds

The nine riders in the landing follow-up have 43 further measured
channels on earlier loaded folds. Use the same signed local inputs
and existing post-transfer names at the numeric slot. Preserve earlier
generated track order and append missing tracks by ascending slot.
In particular retain the T291 leg labels on XSL0104 and the active
motion outlets on XSL0101. Check each output against the separate
diagnostic file digest. Restoring these local tracks is needed for
618 of 1,960 sampled position and forward rows. No desync was observed
in those nine recordings. Keep their 29 launches and all clean
recordings as controls. Use the earlier evidence unchanged for the
first 65 channels, 59 cases and 23 landing cases.

For URA0107 and UES0103 join the retained slot names to the generated
action bytes. Verify the clock and signed channel hash for every
mapped slot, the exact expected set of tracks and the absence of
unassigned tracks. Bind each comparison to the complete generated
clip digest. Do not infer a match when the digest changes. Require
22 exact and 14 empty per URA0107 action, one exact and 17 empty
on UES0103 A001 and 18 exact on each long UES0103 death clip.

## S17 gate aim

T302 identifies UAB0304 under UAL0201 fire at completed state
5121. Ordinals 0 to 5 use slots 4, 6, 7, 5, 8, 9 on root 0.
Check the selected ordinal 1 and root first. Use the exact V2.2
signed transforms at scale 3d6147ae and the measured owner pose.
Do not sort target order or infer a target from collider bounds.
Compare the remaining five eligible slots as a second case.
Preserve Attachpoint spelling, slot 1, and both unnamed positions
2 and 3. Preserve the original aim handling, masks and absence
of model action files. Verify full replay windows and the unchanged
pre-contact poses as well as actual weapon target and orientation.

At 5121 UAL0201 entity 00200036 also selects ordinal 6, slot 1.
Instantiate the independent attach point under 0 with local Y
40de6c33, zero XZ and identity WXYZ. After scale expect 3ec3bb60
and world XYZ 43803fba 424d5d75 4380402a. Keep the rotator active.
It contributed no observed rotation at either side of this shot.
The static six-slot correction by itself leaves the ADFDisruptor01
created at 5122 unequal. Repeat both aim paths in the same match.

## T305 and T307 watched contacts

Use the T305 four-actor runs and the T307 independent calculation for
UAL0301, UEL0301, URL0301 and XSL0301. Both references report named
collision watch queries. Spawn at tick 5, record the pre-command
pose, move, turn and stop on flat and graded terrain. Repeat without
movement. Keep body WXYZ order distinct from Lua XYZW. Match world
XYZ in simulation units and forward XYZ at each script wake through
tick 298. Preserve collision bounds, match checks, command order,
track names, playback time, scale and every unrelated attachment.

Follow each of the eight T307 paths in numeric parent order. Resolve
each local independently using the V2.2 slot and its exact signed
rest transform. Keep the four roots and the exact XSL0301 pelvis.
Restore only the other 26 measured local frames and walking channels.
Use the existing generated selector for every numeric slot. In each
walk replace bound channels in place and append missing tracks in
ascending slot order. Apply measured fractional samples and clock
units as in V2. Clear the motion contribution when the animator
is absent. No held animator was seen here. Do not snap the observed
fractional phases to whole frames.

Verify 7,056 XYZ and forward reads, including 4,528 fractional and
2,528 resting samples, against the same T305 recordings. The previous
provider differs even at tick 5 yet matches every ordinary live state.
Keep poses, actual collision decisions and replay effects separate.
A completed move or matching axis-aligned bounds does not prove a
terrain contact or a matched collision event.

## T308 construction and radar activation

Use T306 registered construction edges URL0105 → URB1101, URB0101
→ URL0101 and URB3101 → URB3201. Run these orders together at
script tick 10 on T113 dry land. Compare an uninterrupted upgrade,
Stop at tick 140 and ClearCommands at 140. Only clearing the queue
canceled the observed upgrade. Check storage, usage, build progress,
factory parenting, radar activation and the two contacts independently.
Do not infer activation from an issued order.

On URB3101 keep the measured frame and slot 1 controller.
During AUpgrade group 228 add the two missing channels at 3 and 8
in that order. Preserve the 401-frame clock and the signed
interpolation inputs. On URB3201 retain the generated selectors.
Use V2.2 signed locals for 0 → 1 → 3 → 8, reparent 3 beneath 1
and 8 beneath 3. Other locals and controller assignments stay
unchanged. The probe measures the new radar at script tick 11,
while it is still being built. No new URB3201 action was observed.

Originally, each completed upgrade differed on 740 points, of
which 660 were the new station and 80 the original station.
The cancellation differed on 256 points of the new station.
Verify ordered XYZ and forward vectors at every observation,
all activation edges and untouched states and checks in both modes.

## T310 UES0202 sinking

At state 16882 on T289 S33, the reference alone created wreck
2ff00694. Verify agreement through state 16881 and the first 338
checks. Observe UES0202 entity 87. Its ADeath02 group 179 uses
slot 0, scale 3d851eb8, clock 14.800020217895508 seconds and
fractional frame 444.0006103515625 at rate one. Reproduce the
reference root world Y 15.757575035095215 instead of the previous
17.129629135131836 with that channel alone. Keep the body motion,
controller masks, other joints, durations and random cursor unchanged.

First test group 179 by itself. For the two other loaded death
variants apply the same slot-0 interpolation rule using their own
signed measurements. Group 177 uses T304 and group 178 uses T310.
Check actual reads and replay identities. Distinguish observed file
usage from evidence that a particular file affects a wreck. Verify
the complete S33 run and revisit S29, S11 and S50 separately.

## T310 UEB1104 release

At state 8081 on S53 the sole unequal entry is e 10400004.
Retain the T291 selected names on UEB1104, the slider on B03
and the observed absence of Floatation. Generate slots 0 through
3 using V2.2 UEB1104 signed rest locals and scale 3dc28f5c.
B01 and B03 remain under the root. B02 is a child of B01.
Preserve the body orientation and debris motion. At release,
verify the reference WXYZ 3f7fffff 34ad413c 00000000 00000000
and the contribution of B01 to height, then the full recording.
Do not extend this result to the rotating UAB1104 ring.

## T311 URL0107 waterline decision

At T289 S40 state 5015, ADeath02 group 251 has advanced to
phase 30. The stored water test uses an earlier sample at phase
26.78218650817871, nine binary32 steps of 0.1 times rate
0.9919328093528748. The previous presentation pose is later at
29.757984161376953. The watched point at slot 2 has reference Y 418c21cf on the
above-surface side of 17.5. Draft7 yields 418be28a and follows
the submerged branch. Compare both branches at the actual read,
including the order and cursor of subsequent random draws.
The next death selects a different numeric slot as a consequence.

Keep the eleven existing rest inputs and assigned names. Use the
T311 local values for slots 0 through 10 on the same 31-frame clip.
Any eligible numeric draw must land on the corresponding point.
Keep scale 3e170a3d and the original timing and masks. Leave the
already equal group 250 untouched. Verify full S40 and repeat
the earlier land and transport regressions that load this action.

## T313 DEL0204 waterline decision

T289 S09 first disagrees at state 11912. Actor 0000002e is
sinking. Group 8 contributes to the slot 18 read. At the same
surface height of 17.5 and with the same starting model, the
reference Y of 17.50425338745 and draft7 Y of 17.48443603516
select opposite branches. Both groups 7 and 8 were used by
the end of the prefix. A load of group 9 later in the recording
cannot explain this earlier difference.

Use the measured local position and signed rotation values
for 0 through 18 inclusive on both used actions, in ascending
slot order. Use their own recorded durations and sample counts,
retaining the active rest, parents, labels and controller
timing. Reject a change in any V2.2 pin. Check the ordered
entries at state 11912 and all later states through the end of
S09. Keep action 9 unchanged pending evidence of a relevant use.

## T309 URB1301 target selection

At T289 S29 state 16612, the observed UEA0103 entity 0000015e
retains URB1301 entity 00800021, ordinal 2, on the reference.
The candidate clears that target. Previous pose and random cursor
578 agree. The aircraft is the only entity with different entries
in the 5454-row sample. T304 and V2.2 record four distinct
static target positions. The model in sim-89 puts all four at
one position.

Apply the measured root rotation and signed local transforms to
URB1301 slots 37 through 40 under 0. Keep numeric slot assignment
and the Target01 through Target04 names in order. Ordinal 2 uses
slot 39. Validate the scaled point there and all three alternative
points. Leave the other 36 local transforms and all enabled actions
alone. Verify the unmodified S29 trajectory and outcomes. A later
mismatch remains a failed recording.

## T313 S10 UAS0103 waterline decision

At T289 S10 state 12601, a UAS0103 sinking read selects slot 10
under root 0. The ninth advance reaches phase 36.362430572509766
of group 100. The stored Y values are 17.376705169677734 on the
reference and 17.502853393554688 on draft7. At surface 17.5 the
reference enters the lifetime branch and draft7 skips it. The
saved cursors are 496 and 497. Three of 2119 entries differ.

Apply the T313 S10 signed local samples to slots 0, 1, 2 and 5
through 12 of ADeath02. Keep the 1001-frame timing and scale
3dcccccd. Preserve the other controls. Compare the saved pose
at the water test, later projectile entries, and the unmodified
S10 recording to its natural result.

## T313 UEL0208 mixed controls in S08 and S09

State 9225 in S08 and 13293 in S09 share a water test on slot 3
under 0. Retain both clocks and masks. Apply group 159 AWheels
at phase 50 before group 158 AOpen. Use the observed AOpen phase
60 in S08 and 0 in S09. The generated Y values at those phases
are 18.131731033325195 and 18.05718231201172. The screened
composition predicts 17.47907829284668 in both recordings.
Test both sides of 17.5 at the actual read.

Use the shared T313 UEL0208 local samples from AWheels slots
0, 1, 3, 4, 6, 7, 8 and AOpen slots 1, 3, 4, 5, 6, 7, 8 only.
Apply each layer relative to rest in observed order. Both actions
were read in both reference matches. Verify prior and later samples,
the first differing water decision and completed recordings.

## T313 S50 UAS0102 waterline decision

At S50 state 9257 group 96 slot 0 at phase 3 gives the sampled
value 17.499984741210938 on draft8. The measured controls predict
17.517663955688477. Check the reference read and the lifetime
branch at surface 17.5. This is a candidate cause until verified.

Use all six measured signed local tracks 0 through 5 of the loaded
ADeath01 at the existing duration. Preserve slot labels and the
other actions. Compare the unchanged S50 recording and retain
any later disagreement.

## T316 UEL0106 at release

In S52 state 5144 the first disagreement is blip 30400012 for
UEL0106 entity 00400012. The generator cursor remains at 167.
Sinker projectile 1040000c originates at slot 0. Group 153
ADeath01 is at phase 8 with group 155 AFold held at phase 0.
The folded root contribution and rest agree. The ADeath01
root contribution differs. Preserve the second water read at
slot 14 and its measured ancestry.

Correct the observed root of group 153 first. Preserve the
numeric binding via the generated root name, retaining other
slot names and masks and all fold keys. Check the unmodified S52
recording before extending the intervention. Group 154 is a
load without evidence of an effect here.

## T314 detached pivots on UEB1104

In the S53 comparison at 8084 the corrected UEB1104 rest hierarchy
and first launch agree. Only debris 1040000e is unequal among 1855
entries. Cursor 517 and generator state agree. Slot 1 B01 stays under
0 until its attachment to 1040000d. Slot 3 B02 inherits that changed
transform before its own launch. Slot 2 B03 is a sibling and cannot
contribute here. The second attached pivot matters after the second
launch. No clip or clock change is indicated.

Use the screened, **unscaled** midpoint of each local bone bound.
For slot 1 the XYZ words are 00000000 3fccccd0 b4c00000. For slot
3 they are 00000000 3ee66690 34200000. Derive these values on
independent visible parts. Keep the ordinary rest and scale 3dc28f5c.
For the two positive-trace inverse bind matrices, form WXYZ from
the first three columns of the matrix. Use binary32 at each step.
Set r to the square root of the trace plus one. W is half r. For
each vector axis i use the cyclic j,k and multiply M[k,j] minus
M[j,k] by 0.5 divided by r. Do not normalize the result. Rotate
each assigned surface point by this orientation then add matrix
translation. Include the origin in each component range. The pivot
is half the sum of its extrema. Use the T314 measurements to check
both that result and the controller update.

Keep the independent central supports. Design a lower circular collar
and an upper circular cap as the two moving parts. Anchor the lateral
supports and fixed generator housing separately so neither can
extend the cap bounds. Keep every point visible on a normal surface
and retain the geometry budget. Verify reconstruction from the
independent form as well as direct generation. On attachment to -1
first add the launch orientation applied to the collision center
[0,0.5,0], then subtract the rotated pivot. Evaluate B02 under this
new B01 pose, without integrating the projectile a second time.
Check both launches and the full ordinary S53 match. No wider rule
for other structures follows from this sample.

## T313 S11 and T314 S01 root controls

S11 state 18219 uses slot 1 under XES0205 root 0. At phase
3.1868879795074463 of ADeath02, group 318, slot 1 is expected
at Y 17.475109100341797. Draft12 gives 17.862897872924805.
The calculated heights straddle 17.5. Use the one measured
changed root control, preserve the other slots and check
the unmodified S11 replay.

On S01 the same UAS0102 motion as S50 controls wreck placement.
The owner 002000ab has adjusted Y 15.68908596 then 15.65688133
across the floor 15.67890644 at advance 141. The root correction
to group 96 restores the missing wreck at 11411, leaving a
failure at 11428. A neighboring UAS0103 ADeath01 group 99
is also active. Test the screened slot 0 samples for this action
at the original scale and duration. Separate an active load
from evidence of a specific later decision. Keep the first
difference of each ordinary replay.
