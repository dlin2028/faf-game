# T130. Does a single name switch the Outer Beacon prefix?

The [earlier split](../T101/findings.md) isolated one level-zero
file. Its last joint changed in three ways. Test all eight
combinations on the earlier background. Separate the effects on
the simulation streams from the mechanism that could explain them.
The [later ship experiment](../T125/method.md) has different
parents and a different split.

## Reconstruct the controls

Use the independent [sim-32 production tree](../../../forms/sim-32/edition.json)
as the source of unchanged files. Check all 6,481 entries and
the manifest. For B substitute the seven [earlier models](../T85/ordinary-models.tsv)
using the [sim-31 specification](../../../forms/sim-31/edition.json).
Require every earlier digest and the entire earlier production
manifest. J is B with the UAA0203 level-zero file alone taken
from sim-32. Require [B and split2a](../T101/arms.tsv) respectively.
Do not use the all-new background or the later D11 additions.

Use fresh server starts throughout. The older [recording receipts](../T101/recordings.tsv)
identify two past stops. Those captures are unavailable here.
Do not recreate their bytes or claim a read of either original
recording. Test the new B and J runs against the actual published
digests of the two earlier live streams. For both, require the first
difference between arms at 14,400, all 51 last states and the two
last checks unequal. Stop before admitting variants on any drift.
Preserve both original failures to report 14,450 independently of
what the new writers do.

## Specify the eight installations before any runs

Change only `content/units/uaa0203/uaa0203_lod0.scm` and its
length and digest in the manifest. Take this file's authored
rows from the [old](../../../forms/sim-31/changes.jsonl)
and [new](../../../forms/sim-32/changes.jsonl) tables.
Bits select name, parent and absolute point in that order.
Zero takes B and one takes J. The final column predicts an exact
match to that control on both live streams.

| Arm | Bits | Slot 10 label | Parent | Point | Prediction |
| --- | --- | --- | ---: | --- | --- |
| B | 000 | Lug10 | 0 | B | B |
| J | 111 | Turret_Muzzle04 | 4 | J | J |
| P | 011 | Lug10 | 4 | J | B |
| N | 100 | Turret_Muzzle04 | 0 | B | J |
| R | 101 | Turret_Muzzle04 | 0 | J | J |
| H | 110 | Turret_Muzzle04 | 4 | B | J |
| U | 001 | Lug10 | 0 | J | B |
| V | 010 | Lug10 | 4 | B | B |

All coordinates below are XYZ in model units. Root is at zero.
The barrel is slot 4 under turret 3.

| Point | X | Y | Z |
| --- | ---: | ---: | ---: |
| B | −0.31679999828338623 | 0.04800000041723251 | −0.23399999737739563 |
| J | 0 | 0.451200008392334 | 0.5472000241279602 |
| Barrel | 0 | 0.451200008392334 | 0.06120000034570694 |

For each axis round the absolute point minus the parent's absolute
point to binary32, ties even. Keep pitch zero, local WXYZ [1,0,0,0],
and the zero-pitch inverse bind with signed negations of the
absolute point. No rescaling. Rounding the local Y at the old point
and adding the barrel Y can add 7.450580596923828e−9 model units.
Keep this comparison separate from the parent test at the new point.
An equal rest orientation cannot establish equal orientation in motion.

Use the [mesh format](../../../forms/README.md#mesh). Keep the
eleven slots. The last label begins at byte 158. The unaligned
label ends are 164 and 174, the aligned joint starts 164 and 176,
and lengths 151,448 and 151,460 bytes. Verify zero padding, all
name pointers, the header offsets at 8, 16 and 28, each joint,
and the complete vertex and index streams. Change no weight,
part, other level or clip. Preserve path order, two-space JSON and
a final LF. Require an independent reconstruction of all mesh and
manifest identities, agreement with both endpoints, and fresh
private installations without links. Seal the identities, program,
launch policy and case order before the first launch.

## Check the actual requests

Use the [T101 server procedure](../T101/method.md) including
the eight ordered AI seats, speed 10, default lead, seed 4165 and
[3,248-byte A29 match](../T110/a29-inputs.tsv). Use the pinned
scfa-re tools, nine ordered FAF 3840 packages, ordinary hooks,
no extra mount and no network. Cap at 14,450. Require all eight
identities with empty result lists, null statistics, no game end
and a confirmed stop by request. Verify every live state and
scheduled check from zero. Preserve all warnings and failures.

On each untouched recording check source zero, every unit advance,
each report and its delivery position through physical EOF.
Keep every strict failure. Require the [stopped reader rule](../T33/stops.md)
using the new advance count. Run first the ordinary reader and
then the [T110 observer](../T110/method.md#admit-the-inputs),
both at focus −1. Enable `SCFA_QUERY_TSV` only in the observer.
Use fresh isolated profiles and streams, verifying files and
inputs before and after each use. Check the entire registry,
ordered notices, exit, all live states and checks against the
server, and every additional reader row against its counterpart.
Separate data reads from metadata. Require positive data reads of
the target model from the selected provider in each reader.
Do not attribute a reader file operation to the server.

Require the actual `uaa0203` receiver model at
`/units/uaa0203/uaa0203_lod0.scm` and its reported blueprint,
argument 2, extended rule, string type and exact `Turret_Muzzle04`.
Separate `cfunc_CreateAttachedEmitterL` and
`cfunc_UnitWeaponCreateProjectileL`. Predict an emitter error
under Lug10 and slot 10 under the new label. Predict a later
projectile resolution at 10 under the new label. Count each
request, result and error in order, with other selectors,
numeric calls, models and failures retained. A missing request
cannot prove a resolution. Reject attribution to XAA0305, which
uses the same token and slot. Preserve new or missing requests
even if the associated streams match. A slot does not establish a
successful creation, projectile, hit or damage.

## Compare the streams independently of the call explanation

Admit B then J. Then run P, N, R, H, U and V in order. A failed
prediction on admitted data leaves the other comparisons open.
A failed input, control, execution or measurement check stops
the affected stage. Keep the failure and any untested cases.
Require an observed operation on the target actor before attributing
a selector result. Absence leaves that attribution unknown.

Score all 28 pairs first through 14,400 and then through 14,450.
Publish exact unequal intervals for states and checks, counts,
first and last discrepancies, recoveries, warnings, command
differences, report positions, extra advances and reader tails.
A single unequal live row refutes the corresponding prediction.
Keep a third history and a disagreement between verdicts.
Report the four edges for each bit. In particular compare R to J
and U to P at the new point, N to H and B to V at the old point.
A pair that changes two bits cannot isolate either effect.

Require an independent recount. Reject a substituted model or
blueprint, exchanged coincident muzzle labels, numeric selector 10,
misclassified method, missing failure, modified sibling, stale
inverse bind, reordered registration, mismatched reader tail,
incorrect result shape, or credit for an absent report. Report a
valid recording gap separately from an invalid comparison.

## What this evidence cannot date

An ordinal, file position or adjacent warning does not identify an
entity or simulation tick. A factor that changes a history does
not identify the first operation responsible. Timing requires an
additional observer with its own specification. Require the same
untainted ordinary output, stable lifetime and army, native update
and publication order, receiver model and operation by the first
differing publication. Check the entire untimed projection against
the above trace. A playback observation qualifies only playback.
Until these conditions hold, leave the operation at 14,400
unattributed. No result here determines an original transform,
natural finish, peer outcome or release candidate.
