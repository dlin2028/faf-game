# Held actions and water decisions in FAF 3840

Preserve sim-90 and all its earlier measurements. Implement new
functional changes only from the screened inputs listed here. A
diagnostic layer is distinct from a verified installation. Preserve
the close-range transport, fire and AI controls while investigating
these new cases. Keep the same timing, numeric order, scale, selector
assignments and motion masks except where a change is specified.

## T316 and T321 UEL0106

In T289 S52 the isolated ADeath01 root correction moved the first
difference from 5144 to 5155. The source entity is 00400012.
The later numeric query uses slot 16 Damage03 under leg slot 2.
At 5155 the same draw selects the same point with the same offsets.
The measured reference Y is 418ba5d3. The prior candidate uses
418c0843. At 17.5 these heights give different underwater branches.
The common final random cursor of 425 cannot resolve the earlier
branch choice.

Retain the existing AFold phase 0 contribution **before** the active
death contribution. Use the T321 signed AFold local samples for 2,
3, 4, 7, 8, 11 and 12, keeping the nine prior bindings and any exact
keys. Use the T316 local samples for group 153 slots 1 through 12,
preserving the previously verified root. Use the same policy for
the measured alternative ADeath02 group 154 slots 0 through 12 on
the verified load. Group 154 has no demonstrated effect at 5155.
Bind by numeric point to the current generated labels, including
Lug2, Lug3, Lug4, Lug7 and Lug8. Replace an existing track in place
or append missing tracks in numeric order. Preserve signed rotations
including crossings confirmed by the V2.2 channel digests. Verify
both neighboring poses on 0, 2 and 16. Repeat all S52 states.

## T313 UEL0401

The S09 comparison had a temporary state discrepancy at 16076
through 16085, then agreement through 18335. Treat the later
sustained failure as a separate observation. At the first tick
UEL0401 entity 000001a2 fires at XSA0101 from slots 74 then 73.
On the candidate, the previous root, slot 9, slot 36 and leaf
pose reproduce both TAA projectile births. The full AActivate mask
is held at phase 0 with rate -5. Preserve that state and use the
four measured constant local tracks in group 170 at 9, 36, 73 and
74. Keep the 432-frame shape and the ordering of the two launches.
Check the measured XYZ, WXYZ and velocity and the state at 16076
in an unmodified replay. A later transient or a different checksum
is still a failure.

## T313 second UEL0401 read

The later sustained S09 disagreement begins at 18336. The same
UEL0401 e000001a2 fires six shots at XSB0203 e0030003d. The
candidate's previous muzzle positions predict all six births in
order 54, 52, 53, 47, 48, 46. The activation is held at phase
zero and rate -5 with the same full mask as the railguns.

Apply the additional measured constant control samples to slots
3, 5, 22 through 24, 28 through 30, 46 through 48 and 52 through
54 of group 170. Keep the four railgun controls. Check both
launch sequences, the state streams separating them and the
original report sequence. The first scheduled discrepancy at
18350 does not identify the earlier ten differing states.

## T322 URB3202 aim point

S50 state 14145 differs only in 30400062 and 5ff00149. The source
UES0203 entity 00400062 uses the same ordinal 0 on target URB3202
005000b0. Correct the chain to 0, 1, 15 (Deck02) using the three
V2.2 signed rest samples and scale 3e000000. Neither adjacent
sample has an active group 232 contribution. Keep other slots
unchanged. Compare previous and current target positions and
source yaw. The reference position is 43448000 418ce3bd 4497d000
and draft16 yields 43445e7d 41917262 4497cf75. The independently
predicted bearing agrees to 1.2e-7 radians in this observation.

## T315 UES0202 numeric position reads

After correcting the sinking root, the four live comparisons
pass. Seven observed marker rows differ on the ship. The model,
scale, parent chain and controller order match for these reads.
Retain slot 0. Use the screened local keys of 5, 14, 23 and 25
on the loaded group 179 ADeath02 with its 1000 frames. Read 14 at
11, 23 at 17, and 25 under 5 at 28. Check the pitch contribution
on slot 5 after motion. The measured pitch correction quaternion
3f7fff4d bb9758bd 00000000 00000000 accounts for the observed
pitch on both sides with their differing local keys. Preserve
aim logic. Compare the terminal outputs and each contributing
pose, then run the two ordinary cases to the same caps.

## T320 XSL0202 sinking launch

S29 reached 18275 after correcting URB1301. Only projectile
1030007b and blip 303000c7 differ in 5779 ordered rows, with
equal random cursor 537. XSL0202 003000c6 uses group 419
ADeath03 at rate 0.6067206264 and phase 21.8419418. No held
walk or fold was present. The previous projectile XYZ was
44a91f58 418c0000 44b9adb3 vs draft15
44a92084 418b6b76 44b9ab89. Slot 16 remains above water on
both providers. Test placement independently from random order.

Use the measured channels at slots 0 through 11 and 13 through
16. Preserve the absent channel at 12, existing rest and Lug7.
Keep the two other loaded alternatives 417 and 418 separate in
the ledger. Their corresponding measured tracks cover the same
eligible attachment selection. Only group 419 has an observed
effect at the first divergence. Repeat the ordinary S29 replay.

## T313 XSA0302 water entry

In S30 state 22885, owner 303000b3 has the same previous pose
and current XYZ on both sides. Its current WXYZ differs. Use
only the unparented slot 0 on XSA0302 with the V2.2 rest words
00000000 00000000 3290d703 3f800000 35200000 00000000 00000000.
Scale translation by 3d4ccccd before composing with the owner.
The scaled Z must be 3067be6b. Keep slots 1 to 3 unchanged.
An inverse-root calculation is within one word of the observed
rotation. Require the engine to produce the exact measured WXYZ
3ef94c2d be9c1bf8 bf40ead2 bea392e3 and replay S30 through its
final result to test this hypothesis.

## T326 UEL0401 right anti-air launch

The corrected left and Gauss controls leave S09 first unequal
at 16077 on the right anti-air pair. Bind group 170 on 7,
34 under 7, and 70 and 71 under 34. Preserve the previous signed
channels. Use the screened constant local samples throughout the
432 frames, including the reverse hold at phase 0. Check against
the measured positions of 70 and 71 at 16076 and the advanced
positions of 1000006c and 1000006d one state later. Retain the
other unequal intervals at 18545 and 18946 until rechecked.

## T326 XES0102 waterline

In S11 the sampled effect at slot 4 under root 0 is below the
17.5 surface on draft17 (Y 17.48790168762207). At advance 11,
phase 33.000003814697266, group 315 at root 0 predicts the
reference point above water (17.569902420043945). Bind the
signed local root on this loaded action. Leave slot 4 and the
engine's draw ordering alone. Test the changed branch and
all remaining states after the first difference at 19611.

## T326 simultaneous gun controls

The same active group 170 contributes at right Gauss and both
riot guns. Apply the 20 screened constant channels at 4, 6, 8,
10, 25 to 27, 31 to 33, 35, 37, 49 to 51, 55 to 57, 72 and 75.
Resolve parents in numeric order. At 16076 and 18336 verify the
80 previous and current local translations and the measured final
muzzle rotations. Preserve engine aim on parents. These samples
establish the local controls. They do not by themselves establish
any launch error. Compare the independent result against the
right anti-air intervention by itself.

## T327 UAS0102 waterline in S52

After the UEL0106 change the first unequal S52 state moves
from 5155 to 11686. At advance 11, the sampled root on
00600084 lies below water on draft18 (Y 17.498191833496094).
The signed group 97 control predicts 17.516084671020508 at
the 17.5 surface. Use the six active local tracks in slot
order, binding 3 and 4 as Exhaust02 and Exhaust01 respectively.
Keep the same parent graph and scale as group 96. Check a
crossing on slot 0 separately from any unobserved weapon use.
Verify the new first state, scheduled checks and outcomes
on ordinary playback.

## T327 UES0201 wreck placement

S50 draft20 first differs at state 18368. The reference adds
2ff0027f at floor Y 411bb07c. The other 3,920 ordered rows
match. Both random cursors are 410. On 0000015c use the group
174 A001 action with measured signed root track, scale 3db851ec
and no parent. The consumer reads phase 1080.001953125.
Preserve the rest frames and all other tracks. Check for the
wreck and later replay differences. Keep the observed alternative
clips separate until their individual reads have been verified.

## T331 XES0205 sinking

The XES0102 correction in S11 leaves a first difference at
19821. At phase 2.8118059635162354, the XES0205 group 319
root contributes to slot 1 on 000000b9. Draft22 gives Y
17.86287498474121 above the surface. The measured local gives
17.472919464111328 below. Apply only the signed root on group
319 and on the other separately loaded unequal group 317.
Preserve group 318, all rest and all other points. Group 317
has a reference read alone at this stage. Check the first
changed draw, then ordinary replay through the terminal result.

## T327 UEA0107 held takeoff

After group 97, S52 first differs at 15253 on draft24. The
carrier 0040001b holds group 121 at phase 55. Its sampled
Back_Left_Exhaust follows 0, 2, 7, 15, 30. Draft24 gives Y
17.594350814819336. The measured controls predict
17.215726852416992 below the 17.5 surface. Preserve 0 and 2
and the T291 controls at 5 and 6. Restore the active group 121
controls on the four related engine paths, slots 3, 4, 7 to
18, and 28 to 31. Use the existing numeric labels including
Lug15. Preserve all rest frames and seat bindings. Test the
queried height and subsequent lifetime draw, then repeat S52
and the transport controls. Only the left rear path is tied
to this first unequal sample.

## T331 XSA0302 water effects

The XSA0302 root corrects the pose at 22885. The next unequal
state is 22907. Given the matching previous owner pose on
303000b3, slot 1 below 0 reproduces Y 17.602432250976562 in
the reference and 17.307130813598633 on draft20. At the
surface 17.5 only the latter takes a lifetime draw. The cursor
is 511 versus 512. Apply the remaining three eligible signed
local rest points 1, 2, 3 under root 0 at scale 3d4ccccd.
Keep Lug1 and the two exhaust labels. Slot 1 is the measured
query at this state. Verify the ordinary S30 recording.

## T333 damage trial attachment samples

In the eight pilot injuries all scored lifecycle results match.
Of 1,721 sampled points, 356 differ. Repair only the first
unequal controls for these samples. Preserve independent geometry,
the UEL0106 group 153 tracks already corrected by T316, and the
existing aim adjustment. The latter contributes the same WXYZ
3f800000 b80dc000 00000000 00000000 at UEL0106 slot 9 and
XSL0101 slot 4 from tick 6. At script tick 56 onward, apply
the active group 406 local samples at slots 4 and 8 in XSL0101.
At spawn, correct UAB1101 slots 0, 1 and UEB1101 slots 0, 1, 7
using the measured signed rests. Parent Exhaust01 at 7 under
B01 at 1, preserving the latter's independent yaw (3f7e743a
00000000 3de0bc62 00000000 at tick 18). Keep all other labels
and frames. Recheck both probes and ordinary scripts through 240.
A match here cannot establish whether another effect used a
sampled slot.

## T327 UAS0201 torpedo slot

At S29 state 23778, ship 00600108 uses group 104 at phase
63.00000763, reading the prior sample at 60.00001144. Advance 20 on draft20 places Projectile02, slot
7 below root 0, at Y 17.3550338745. Measured local transforms
predict 17.604341507, crossing the 17.5 threshold. Use the
signed root and 15 active controls of that action at the existing
registered slots. Keep unnamed supports and scale intact. Verify
the query at 7, then the remaining states of the S29 replay.
The other numeric positions are alternative reads and have no
separate causal attribution at this state. Root alone recovers the
pose. Changing only slot 7 does not. Check delay 3f396f24 and
cursor 263 against the observed 3f5a9cf6 and 266.

## T327 URS0201 second wreck

S50 draft25 reaches state 19272. A read on group 271 ASink02
drives slot 0 of 005000bc. Keep the existing rest root, URS0201
binding and 3ef851ec scale. Use the signed group 271 local root
over the recorded phases. The measured floor crossing at advance
237 goes from Y 9.82738 to 9.75303 past 411c213a, with placement
one advance later. Check placement, the actual crossing and the
remaining replay. Use rounded frame rate 426fffff. Reference wreck 2ff02416
appears at 430961e0 411c213a 44861ea3, cursor 37 on both
providers. No change to other tracks or branches.

## T335 UAL0106 held fold and sinking

At S52 state 15760 owner 0020003d holds group 80 AFold01
at phase 0 and rate -1 below group 79 ADeath02. The latter
moves from phase 1.0378756523132324 to 2.075751304626465.
Evaluate the prior sample on 0,3,5. Slot 5 crosses to
Y 17.722795486450195 from draft27 Y 17.341445922851562.
At water Y 17.5 only draft27 consumes a lifetime draw,
yielding cursor 295 instead of 294. Use the eleven and six
signed channels measured for 79 and 80 at scale 3da3d70a.
Keep the matching rest controls and generated names. Group 78
has no read here and eleven channel differences. Leave it open.
Require both actual reads. Confirm this decision and recheck
the full recording. Only 79 changes the branch in isolation.
Both groups are needed for exact placement. Slot 9 in 80 is an
extra outside the observed path. Leave it open with group 81.

## T334 initial ground controls

For each injury3840 probe use the first divergent numeric slot at
script tick 5, before either hit. Require both installations to
have read the same model path and the selected key and numeric
slot to identify an existing measured control. The 99 paths on
99 models include two root controls already adjusted under T333.
Apply signed XYZ and WXYZ from controls.tsv in model-local units at
those slots. Use the measured parent, preserving all other slots,
scale, generated bindings and the independent surface. The only
changes to parent indices are XRL0305 16 under 2, XSB2301 2
under 1, XSB4201 and UAL0205 and XSB2304 3 under 1, and URL0303
20 under 12. Preserve prior links for earlier editions and check
full generated parent order during reconstruction. XRB0304 retains
its lowercase root. Recheck tick 5 and subsequent poses, direct
reads and live streams on both members of all 28 pairs. These are
probe observations. They do not by themselves identify a desync.
Keep discrepancies beginning after tick 5 separate.

## T336 destruction and initial motion

T334 produced 26 later differences on 19 actors, 591 of 2,094
samples. Apply the 25 measured signed controls in bindings.tsv,
including the seven contributing non-root controls. Preserve the
three already matching corrections from T316, T320 and T335.
A root-only correction leaves 142 unequal readings. Include a
case-sensitive xsb4202 binding at XSB4201 slot 0 and retain the
existing other tracks on DEL0204 and UAB1301. For group 324 on
XRB0204, a startup action beginning at tick 6 has no matching
root. Do not supply a root track, even a rest-equivalent one.
The independent format requires a positive track count. Retain
the sole generated track under an unused label NoControl324
after checking that the model lacks that selector. Do not infer
a binding for the unobserved emitters. Keep action clocks, generated geometry and prior names intact.
Use both members of the original pair to prove reads by model
and action. When the action has no earlier read proof, use the
ordinary recording pin, case, group, provider and positive read
count in a dedicated action ledger. Check held and fractional
samples and all ordinary replays. Recheck the 99 earlier paths
after tick 5 separately for later controls masked at spawn.

## T337 UAL0106 absent fold channel

S52 draft32 diverges at state 15777. Slot 9, generated binding
Lug9, has no channel in group 80 AFold01. Remove only that track
after retaining the eight other bindings. Do not synthesize a
rest-equivalent track. Preserve the same slot in group 79 and
the independent model. The waterline comparison uses the prior
pose at held phase 11. Expected Y is 17.503257751464844 against
draft32 Y 17.3626766204834. Current Y 17.49761962890625 would
select the wrong branch at threshold 17.5. Expect cursor 266
instead of 267 and no extra lifetime draw. Recheck the full game
and the transport, movement and damage controls.

## T336 additional moving paths

After the initial corrections recheck every later sample. Of
62 affected pairs, 39 require follow-up alongside the T336
controls already specified. URL0303 slot 20 inherits its motion
from T336. For the other 38 include the measured signed controls
at the existing generated bindings, preserving the parent chains
and clock. Positive action loads in both pair members must agree
with the installed recording. Reuse the UAB1301 root values on
UAB1201 and XRB0304 where the signed digest and clock agree.
Keep group 58 for UAB2204. Recheck every unequal and formerly
equal point through disappearance, including group 324 with no
matching model track. Keep an unresolved result open even if
all scheduled checks match.

Two of the 38 are name resolutions. Groups 378 and 382 are
retained actions in units.nx2 and agree across providers. Keep
their bytes intact. Name XSB2204 slot 2 and XSB2304 slot 3
Light to address the two existing bindings. Check both action
identities, rest parents 0 and 1 and absence of a competing
selector on each model. No extra generated action is permitted.

## T337 XSS0201 wreck placement

At S29 draft30 state 24221, XSS0201 007000ed reads group
442 ADeath02. Phase 592.6532593 at advance 179 uses rate
1.1036378145. The wreck wait uses the root, selector 0, and
floor Y 4107f6da. The signed local root predicts adjusted
Y 8.59958363 then 8.43980694 at advances 177 and 178. The
pilot remains at 14.41812134. Apply the one measured root
to the generated XSS0201 binding, preserving every other
track. Keep slot 9 unbound. Wreck 2ff022de appears at advance
179 at 44b4c2ea 4107f6da 44ecc758. Removing its two rows
recovers all 5,539 other entries. Both cursors are 73. Verify
the complete unmodified replay. Other slots are
alternatives and 441 has no reference read here.

## Edition and reconstruction

Add sim-91 as a separately selected edition. Preserve the default,
the retained FAF packages, prior ledgers, geometry recipes, engine
build, launch modes and every sim-90 binding outside this list.
For sim-91 only, merge held-anchors by actor and numeric slot
with structure-anchors. Reject duplicates or invalid parent
order. Use the active generated names for held-motion after
the earlier transfers. Merge with movement-motion by clip
and numeric slot before assigning tracks. A matching name
replaces the existing control in place. Append missing names
in that order. Reuse any sample already in movement-values by
digest. Include only new signed data in held-values and validate
each modified channel against the screened group and sample
count. Apply the two negative bindings above. Require recorded
loads in the action inventory, the stock access tables or the
paired injury evidence. An existence test is insufficient.

Check direct generation against independent assembly of every
model and action, including the two retained death actions whose
only change is generated selector resolution. Demand the full
installed and relocated manifests, with altered contents rejected
by the preceding edition. Recheck the T114 quartet in both orders,
T03, T07, AI variations, earlier combat, transport and the paired
scenarios, and all three long recording sets. Count unequal rows,
missing suffixes and mismatching native reports separately. Verify
the six previously divergent cases without the private stock field
mount as a separate dependency check. Never infer a public peer
result or a natural game end from a capped scenario.

## T341 URS0302 sinking intervention

S29 draft38 now agrees through state 25118. A view differs at
25119. The reference creates a reclaimable of value 3024 at
4517f648 41027e6b 44928e98 at 25264. The same creation arrives
96 beats later on draft38. Of 34 observed action paths in the
remaining interval, the only unequal naval action is URS0302
ASink03 group 281. Both full runs read it at ordinal 1915.
Groups 279 and 280 have no positive reads here.

Test the signed 34 differing controls in the screened group 281
at scale 3df5c28f. Keep the four unbound numeric slots, existing
generated aliases, parents, rest controls and clock. Match the
numeric water query and the subsequent floor crossing against
the focused runs. Confirm causality separately from full-replay
effect. Neither a read nor this intervention alone establishes
which other numeric selections the engine uses.

## T341 paired observations

On S29 the first unequal rows at state 25119 concern two attached
entities on URS0302 00500146. Group 281 advances from rest to
phase 408555e9 (use the measured binary32 phase in the table).
The observed playback rate is 3fb1c7e0 with frames per second
41f00001. Resolve 5ff00205 through 0,5,29 and 5ff00341 through
0,2,28. At each terminal slot compose pitch WXYZ 3f800000
b80dc000 00000000 00000000 on the left of the sampled local,
then compose with the parent world transform. Normalize the
resulting WXYZ once at the attachment. The first difference is
in the attached entities. The random cursor is 207 on both
readers. Every tested proper subset of the three controls
leaves an unequal world pose on the corresponding path.

The group 281 root crosses Y 8.15586376 at state 25263, from
8.32771683 to 8.11351967. The next beat creates the reclaimable.
There is no active waterline read at this instant. Keep group 14
unchanged. It starts on another entity in the same update.

## T345 held aim and moving weapon points

The T343 group 1 automatic UEL0401 shot at script tick 28
exercises group 170 at a hold. Resolve the right gun through
0, 8, 35 and 72 in that order. At state 27 use the active
unchanging local transform on each slot, then apply yaw and
pitch. Slot 72 uses WXYZ 3f800000 34800018 353ffffc 35800002
before aim. Do not substitute the rest orientation or add
recoil to this observation. Check the state 28 previous pose,
the first returned projectile XYZ and WXYZ, and the subsequent
velocity XYZ 4205c68a 401526d2 42470a6d. All 102 projectile
births must match on the existing group 170 correction.

Use group 0 as a separate animation test. XRL0403 uses the
retained XRL0404 model with scale 3d6978d5. The sim-90 ordinary
trial reads group 343 once. On that existing 351-frame walk
replace the simulation controls on slots 25 through 41 using
the signed functional values by numeric slot. Preserve track
order, every other channel including 0, all parent and rest
values, the clip duration 413aaaab, the controller and the
independent visual design. All 17 slots have parent 0. Reject
an absent channel, mismatched selector, digest or frame count.
Check completed states 32 and 34 against the attached controls
before the observations at script ticks 33 and 35. Require
fractional phases 24.299997329711914 and 29.699995040893555
at the measured rate 3.5999999046325684, and verify XYZ WXYZ
and forward. Do not round the phase to an integer frame.
The 136 unequal forward or position samples on sim-90 are
diagnostic. The firing turrets and the ordinary recording were
already equal. Preserve all 12 births and compare the ordinary
state, check, view and ordered entry streams again.
