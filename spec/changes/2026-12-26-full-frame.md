# Carrier controls and inverse bind matrices

## Scope

Use the [sim-31 description](../forms/sim-31/edition.json) and the
[T82 observation protocol](../reference/fixtures/T82/README.md).
Adopt the independently designed K07 carrier only after its isolated
five placements, twelve startup cases and seven combat cases pass
their live criteria. Recheck the combined release separately. Keep
the [earlier control convention](2026-12-26-launch-controls.md),
all public names, lower detail, texture coordinates, weighted art,
indices, clips, engine, game rules and replay behavior unchanged.
No recording, location or heading may select a different layout.

## Joint record extension

Use the same six fields per joint and the same SCM revision 5
offsets as the [existing reconstruction](../forms/README.md).
Only the **fourth** JSON field gains a second allowed representation.
Every earlier finite pitch number retains the exact earlier encoding,
including the signed zero translation on a zero angle.

For an independently designed terminal with a compound rotation the
fourth field is a four-number array in WXYZ order. It represents the
unscaled rest orientation in the model frame. The sixth field still
holds the local rotation as it will appear in the file. Reject a wrong
length, a nonnumeric or nonfinite value, or a length of zero or
nonfinite length for the rest quaternion. Do not change the magnitude
of the stored local rotation.

Compute with binary64 numbers until writing the result. For the
new controls the parent rest position is (u,v,r) and the parent has
pitch a in radians. Let the rounded local displacement be (x,y,z)
and the rounded local rotation (e,f,g,h). Set C = cos(a), S = sin(a),
U = cos(a/2), V = sin(a/2). Use the following records.

* Rest position is (u+x, v+C×y−S×z, r+S×y+C×z).
* Rest orientation is (U×e−V×f, U×f+V×e, U×g−V×h, U×h+V×g).
  Store these components without intermediate binary32 rounding.

For the inverse bind divide each rest component by the four-element
Euclidean norm, yielding (w,i,j,k). Form the following rows of R.

| Row | X | Y | Z |
| --- | --- | --- | --- |
| 0 | 1−2(j²+k²) | 2(ij−wk) | 2(ik+wj) |
| 1 | 2(ij+wk) | 1−2(i²+k²) | 2(jk−wi) |
| 2 | 2(ik−wj) | 2(jk+wi) | 1−2(i²+j²) |

Append zero to each row, then append a last row containing the
negative dot product of each column of R with the rest position,
followed by 1. Start each sum at positive zero and accumulate in
XYZ order. Negate after summing, preserving the sign of zero.
Write these 16 numbers, the three local values and the four local
rotation values as little-endian binary32 at the usual joint
offset. Preserve the label reference at 92 and write the signed
parent index at 96. Leave the remaining bytes unchanged.

## UAA0310

Use only the highest detail for the independent carrier. Require
slot 4 to be the existing unweighted support `Lug4`, a child of the
body at the origin. Preserve its current orientation, the forward
connection at 14 and all art. The two slots below are unweighted
leaves originally under the body. Reparent both to 4. The numbers
in this table are **local model coordinates**. The .04 gameplay
conversion is already accounted for. Round each number once to
binary32. The origin, coordinate directions, and starting layout
are those of our independent assembly.

| Slot | Name | Local XYZ | Local WXYZ |
| ---: | --- | --- | --- |
| 13 | Center_Muzzle | 0, 30.602514266967773, −0.00000515919828103506 | 0.7071070671081543, 0.7071065306663513, 1.1520225484673574e−7, −1.1520234721729139e−7 |
| 15 | Attachpoint01 | 0, 5.130435943603516, −230.7019805908203 | 2.3841855067985307e−7, 1.9470724055281607e−7, 1, 1.9470724055281607e−7 |

For each slot use the general rule above. Reject a wrong initial
name, occupied child, different parent or existing skin assignment.
A re-encoding must produce K07 in the [identity ledger](../reference/fixtures/T82/models.tsv).
That identity checks the recipe. No external model or pose is an input.

## Verification

Read the generated frames independently. Require the bind to
return the origin and three basis points through the full chain
to within 0.00004 model units. Check all other joint bytes,
vertices and indices against sim-31. Verify every earlier scalar
pitch edition and reject malformed array fields. Recheck the
[280 public observations](../reference/fixtures/T82/flight-findings.md)
and the independent design alternatives. Repeat both script modes
against the known ordinary reader and verify each complete file
before accepting observations. In a combined standalone run,
require restoration of the 75 targeted final2 updates, retention
of other earlier matches and a separate record of any other
differences. Check all four short recordings and every release file.
Never substitute this test for peer or service verification.
