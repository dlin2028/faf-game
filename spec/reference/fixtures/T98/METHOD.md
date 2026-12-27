# T98 · Does changing the attachment select the rounding?

Preregistration only. [T96](../T96/findings.md) changed a moving
ancestor. It always attached the parcel to `dock`. Do two terminals
with equal model-space rest transforms transfer different world positions?
Test only the synthetic FAF 3840 sim-32 fixture with the pinned scfa-re
build. No original data, provider change, ordinary match or service claim.

## Cases

Freeze [the plan](plan.json) before generation. Reconstruct the
[T96 inputs and schedule](../T96/METHOD.md) in fresh isolated directories.
Use its field, seed 9821, roster, mount order, scale, slider, two tracks
and independent units. Compare the 13 files plus one private receipt.
Preserve the T96 method and its rejected reader. Bind each new receipt
to this method, plan, T96 version, clock, case and observation mode.

| Case in order | Target slot | Last rail key | Cargo X at 9 | Cargo X at 10 through 15 |
| --- | --- | --- | --- | --- |
| DB | dock 5 | 7 | 95 | 93 |
| PB | plain 6 | 7 | 95 − u | 93 − u |
| DF, held | dock 5 | 7 + u | 95 | 93 − u |
| PF, held | plain 6 | 7 + u | 95 − u | 93 − 2u |

Use [T96's script](../T96/observe.lua) for DB and DF. For PB and PF
change only the final argument of `cargo:AttachBoneTo(0, owner, 'dock')`
to `'plain'`. Keep both names in the point list. Within each selector
only the rail end key changes between base and fine. Spur ends at 7.
Open neither fine case until DB and PB pass. Recheck DF before PF.
The earlier dock fine result is known. PF and its comparisons are new.
In the plan add each signed step count times the stated world step
to the corresponding base X at each tick.

## Predictions

Use [T82](../T82/frame.mjs) with [T90 relative keys](../T90/review.md)
and [T95 link rounding](../T95/findings.md). Let `f` round to nearest
binary32, ties to even. At X in [64,128) one step is `u = 2^-17`
world units. Write `e = 3u/8`. At tick 9 the reversed half-step
`f(99 − u/2)` gives 99. At 10 through 13 rail X is `R = 97` or
`97 − u`. Rest R is 103 at 8. Masked R is 101 at 14 and 15.

* Dock X is `f(f(f(R − (1+e)) − (2+e)) − (1+e)) = R − 4`.
* Plain X is `f(R − (4+3e)) = R − 4 − u`. Each separate 3/8 step
  rounds away. The combined 9/8 steps round to one.

Require all owner readings to follow T96, including both point APIs.
At 8 the parcel reports self at (120,16,80) **before** attachment.
The instantaneous attachment position is unknown. At 9 through 12
expect parent owner and cargo at the selected point with Y 16 and Z 76.
Detach after reading 12. Expect self and the last attached position
at 13 through 15 even after masking rail after 13. Equal cargo X on
dock and plain with the same motion rejects transfer. A one-tick lag
predicts PB still at 95 − u at 10. Continued following predicts PB
at 97 − u at 14. Use T96's sentinel, canonical nine-digit decimals
and exact binary32 equality throughout.

## Admission and publication

1. Requalify the [T90 revision 2 clock and diagnostics](../T90/clock/DESIGN.md)
   by role. Require 33 clock rows and setup wait 4. Preserve any initial
   rejection. Only its exact pre-begin exception with an unrelated
   same-kit, same-role control can qualify. Report the fault.
2. Per case use one sampled server at speed 10 through beat 32.
   Reopen its untouched recording twice at focus −1, first with a clean
   reader, then with the identical sampled script. Clean skips birth,
   bone, pose, parent and animator queries. Keep all actions, waits,
   the wake task, detach check and only the nine D3V1 rows for begin,
   precision, two spawns, armed, wake, release, mask and end. Require
   their exact projection and all 98 sampled rows in both sampled roles.
   Clean tests reader queries only. The recorder remains sampled.
3. Verify actual tools, mounts, input identities, reads where traced,
   both meshes, clip, registry, warnings, source, advances, exits and
   stored report independently. Require all 33 live states and check 0
   to agree within each case. Use the [T91 boundary](../T91/boundary.md)
   for clean versus sampled playback. Require identical registry,
   checks and all states through advance count plus three rows, equal
   army 0 packets and entries on every shared beat, and full coverage
   through the final state. Validate and count unilateral later packets
   separately. Keep all post-32 readings outside treatment scores.
4. Compare clean to clean and sampled to sampled. Require stable distinct
   birth IDs, equal check 0 and identical ordered entry keys throughout
   live play. Independently parse every raw column and packet count.
   Use [T96's corrected key](../T96/reader.md) for every changed entry,
   `e ` plus the parcel's observed unsigned ID in eight lowercase hex digits.
   T96's dock-only event and first-entry checks cannot score T98.

Predict differences in state, packet and parcel updates only at beats
8 through 32 for DB versus PB, DF versus PF and DB versus PF.
At fixed selector predict 9 through 32 for fine versus base.
Require every beat in each range. The offset is a separate hypothesis.
It does not establish when the engine applies attachment. A stricter test
asks whether the current sampled X alone predicts equality here. PB and
DF differ at 9 but converge at 10. Predict only beat 8 differs. Score
this diagonal last, separately in each lane. A later difference rejects
that stronger prediction without identifying its cause.

Stop progression at the first failed control, unexpected input, timing,
query effect, diagnostic, key or prediction. Retain full evidence and
the first discrepancy per lane. Failed admission leaves transfer open.
A publication miss does not erase a qualified point result. Never
retime, tune or infer unsampled values. Check 0 predates the experiment.

## Separate held falsifier

After T98 closes, test the sign on a different synthetic pair under a
separate receipt. Reuse the T90 stationary template with IDs `zkt9801`
and `zkt9802`, its root cubes, and the T96 joint and clip recipe.
Use base only at owner X 56 and parcel X 72. Keep Y, Z and the schedule.
Run dock then plain. Change only the selector within this pair.
Here `v = 2^-18`, so `e = 3v/4`. Dock loses three steps and plain
loses two. At 9 predict `47 − 3v` versus `47 − 2v`. At 10 through
15 predict `45 − 3v` versus `45 − 2v`. The sign prediction is **+v**.
It challenges a universal negative sign. It remains unmeasured.

Apply the same controls with the new IDs, coordinates and decoded
owner points. Extend the precision row with 45, 45 − 2v and 45 − 3v.
Stop this separate study on failed admission, any owner disagreement
between selectors or the first wrong position, parent or release.
Record publication independently. Do not substitute another site,
revise T98 or transfer either prediction to production units.
