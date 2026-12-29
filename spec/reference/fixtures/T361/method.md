# T361 | Sonar structure upgrades

Two missing action paths in the frozen T359 cross92 layer have positive
reference reads. Both are selected by the structure being upgraded.
The upgrade target does not drive the source clip. Its build fraction
sets the position of the source animator.

## Reference evidence

Use the T289 3840 reference jobs, pinned original packages, native
recordings and headless reader identified by T359. Verify each job's
recording and reader access digests in loads.tsv. Number every reader
read event starting at one, excluding stat. The three At columns list
ordinals for the source model, replacement model and action. They are
not simulation ticks. The actual orders, entities, fractions, controller
states and completion times for these particular upgrades were not
recorded by the access tracer.

| Game | Eligible source → replacement | Replacement model | Clip |
| --- | --- | ---: | ---: |
| S11 | XSB3102 → XSB3202 | 2140 | 2141 |
| S30 | XSB3102 → XSB3202 | 2213 | 2214 |
| S51 | UAB3202 → UAS0305 | 1363 | 1364 |
| S52 | UAB3202 → UAS0305 | 2419 | 2420 and 2659 |

The replacement model immediately precedes the first clip read in
each game. The second S52 read has no new replacement model read.
It cannot distinguish another source from a retry or establish an
instance count. All four T289 original readers match live states,
scheduled checks and results. This does not identify a desync due
to the missing inputs. Earlier saved diagnostic snapshots do not
supply a reliable active upgrade clock for these witnesses.

The reviewer checked the winning 3840 unit definitions, inheritance,
upgrade selection, effects and completion handlers, plus the pinned
scfa-re animation behavior. Both sources are stationary sonar
structures. Their sole declared upgrades match the target's direct
predecessor. On an upgrade order a valid structure chooses the
source display's target-specific entry if present, otherwise the source
upgrade animation. Neither source has a target-specific override.
XSB3202 also declares the UAB3202 path. It is a mobile submersible
with no outgoing upgrade. Its class does not use the structure upgrade
state and none of its six controls bind the open action. These facts
and the read order support UAB3202 as the source. Preserve T359's
path-only observation for the shared clip until a direct owner trace.

## Inputs and transforms

Check T254 controls and channels for groups 67, 386 and 389. Compare
the generated side with sim-91 manifest
52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e.
Cross92 changes none of these models or clips. The original model
and action providers are units.scd. Their 3840 behavior definitions
come from the winning FAF packages. Match the numeric slot before
testing the case-sensitive track name on its own side.

| Group | Action | Keys | Duration bits | Scale bits | Required bindings |
| --- | --- | ---: | --- | --- | --- |
| 67 | UAB3202 open | 76 | 40200000 | 3d75c28f | 16 |
| 386 | XSB3102 upgrade | 45 | 3fbbbbbc | 3d4ccccd | 6 |
| 389 | XSB3202 with the shared open path | 76 | 40200000 | 3d4ccccd | 0 |

Apply the 22 exact signed local rest corrections in anchors.tsv.
UAB3202 slots 1–6 are under 0. Slots 7/8, 9/10, 11/12, 13/14
and 15 are under 1, 2, 3, 4 and 5 respectively. Slots 0, 5 and 6
have tracks equal to rest. All others move. On XSB3102, 1–5 move
under the rest track on 0. Both roots are under the owner. XSB3202
already matches its six parents and local rests. Keep them.

The selector fields in inputs.tsv and channels.tsv give the existing
generated labels. Bind by slot. In particular UAB3202 slots 1–5
currently use the same anonymous labels as XSB3202 slots 1–5.
Use independent noncolliding labels for these UAB3202 slots in
the generated model and action. Keep the public root, Probe at 6
and Tower_02 at 15. Recheck all six group 389 bindings as none.
Blind reuse of the five shared labels introduces five extra tracks.

Join inputs.tsv to values.tsv by refSha256. Expand singleton columns
to every key. Otherwise take each comma-delimited binary32 word in
order. Pack seven little-endian words per frame, XYZ then WXYZ, and
verify the signed digest. Keep the signs of quaternions and zeroes.
The 22 channels include 18 moving and four rest tracks.

## Controller and gameplay

1. After the source accepts its upgrade order, the target exists as
   the focus unit. Disable the source's default toggles, transfer
   any tarmac ownership, create a source animator and hide the target
   root recursively. Start one nonlooping action on the source at
   zero rate. Default relative mode covers all source bones. No
   additional source pose controller was identified on these routes.
2. While the source lives, seek to the target's current completion
   fraction once every simulation tick. Repeated fractions hold the
   pose, including pauses and stalls. Clamp to [0,1]. Round each step
   to binary32. Multiply duration by fraction for seconds. Multiply
   seconds by the rounded quotient of last key index over duration
   for phase. The seek changes position. The update handles signaling.
   Zero rate does not remove the pose.
3. Use V2 interpolate. Join the interpolated key with the inverse
   unscaled rest, scale the resulting XYZ only, then join with the
   prior scaled local. Join each resulting local with its current
   parent in increasing slot order. Preserve rest tracks even when
   they appear redundant. Roundoff changes signed results on the
   target chain. Compare the forward vector from rotated positive Z.
4. A sampled fraction of one ends the seek loop after its one-tick
   wait. Set rate +1 only if the source survives. The successful stop
   handler restores toggles, notifies the upgrade, reveals the target
   hierarchy, plays completion feedback and destroys the source.
   Do not assume a visible final +1 frame or a wait for clip duration.
   Failure restores toggles and tarmac ownership, destroys the
   animator and returns to idle. Neither source supplies a replacement
   active animation here.
5. UAB3202's declared targets are Tower_02 and its root. The tower
   point depends on 0, 5 and 15. Probe follows 0 and 6. XSB3102
   uses its root for idle sonar effects. The idle pulse on these
   sonar units repeats after 61 ticks while active. T06 and T15
   supply earlier emitter and selector evidence in queries.tsv.
   These accesses were not separately observed during the four
   upgrades. The reviewed seek and pulse logic has no explicit
   random selection. Effect creation and cancellation still require
   paired event and random-stream checks.
6. With active intel, UAB3202 → UAS0305 changes nominal sonar radius
   from 288 to 448 and maintenance energy per second from 100 to 500.
   XSB3102 → XSB3202 changes these from 180 to 348 and 20 to 200.
   The completed XSB3202 activates maintenance and requests a dive
   when it has an original builder. Record the actual transition
   separately from action playback.

## Calculation checks and open measurements

progress.tsv and stages.tsv are calculated tests with identity owner
at the origin, full masks and no concurrent controllers. They cover
both inactive states, progress, an identical held fraction, resume
and terminal seek. The before and cancel-rest rows model absence of
the animator. The complete rows are endpoint inputs, independent of
whether a real source survives to that update. At half progress the
phases are 37.5 and 22. Rebuild every signed local, delta, parent,
output and forward from the screened inputs. All 220 rows reconstruct.
These vectors are not sampled stock ticks. A runtime capture must
supply actual body XYZ/WXYZ, target completion, controller order,
pause and interruption timing, post-controller pose, final consumer
position and any resulting state or random-stream differences.

## Source and replacement boundary

endpoints.tsv compares the unscaled signed first and final keys with
the two corresponding model rests by numeric slot. Every first key
equals the source rest. The final keys and parents match all six
XSB3202 replacement slots and UAS0305 slots 0–15. The scales agree
within each pair. This is an independent way to check owner, endpoint,
quaternion sign and parent assignments. It does not imply equal world
poses across a change in body orientation or a new controller.

For a separate replacement-only comparison, replacement-anchors.tsv
lists the 15 UAS0305 rest differences on sim-91. Preserve the public
bindings including Tower_01 at 5 and Probe at 6. The root and Muzzle_01
at 16 under 0 already match the required chains. The muzzle has no
corresponding source key. XSB3202 already matches all six slots.
Keep the 22 source corrections separate when measuring the effect
of these 15 replacement corrections.

UAS0305 group 116 death has no confirmed reference action read in T254
or T359. Its existing generated 751-frame action binds only to the
root. That track differs and 16 tracks are omitted. These comparison
classes remain unchanged by the 15 replacement rest adjustments.
Test idle emitters, target queries, contact and sinking separately.
No death action change is specified here.
