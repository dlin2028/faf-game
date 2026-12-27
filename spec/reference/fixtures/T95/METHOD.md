# T95. Where does a stationary unit round its two-link frame?

D1 diagnostic v1 for FAF 3840, sim-32, scfa-re commit
3478e1617c8d20e97d5ec1789c58b70ebf759406. This design and
[prediction table](predictions.tsv) precede the fixture and any native
observations. All offsets are original synthetic arithmetic choices.
No original unit, clip, model, pose, layout or motion is an input.
This diagnostic cannot establish service, release, replay exchange
or standalone equivalence.

## Question and first falsifier

The public project specifies parent-relative unit poses in
`spec/reference/models.md`, strict position queries in
`spec/reference/model-queries.md` and explicit XYZW creation in
`spec/reference/entities.md`. The complete rest rule is
`spec/changes/2026-12-26-full-frame.md`. Use only an authored
stationary unit without a slider, attachment, animator or order.
The first test needs one actor and one heading. Two endpoints agree
in real arithmetic. They differ by one binary32 step on all three
axes if each link adds its own displacement to the rounded world
position. A neutral spacer leaves the direct result exact.

Test the public T82 calculation in
`spec/reference/fixtures/T82/frame.mjs`. Read the chain from each
generated slot with `controls`. Call `world(chain,[x,y,z,w,i,j,k],1)`.
Take only the first three elements. Each local translation uses its
parent's rotation before the world addition. Round the rotation
products, matrix entries, XYZ dot sums, additions and quaternion
products as in T82. Keep intermediate rotations at their composed
magnitude. Terminal normalization cannot affect the reported XYZ.
Never feed any measured position or heading back into this prediction.

## One mesh and one owner

Reuse the independent T90 D2V2 clock U input recipe including its
match, flat Relay derivative, armies, registry, blueprints, inert
unused clip and mounts. Verify its design receipts. Replace only
`/units/zbv9000/zbv9000_lod0.scm`, the scenario script and the
private receipt. Keep each mount separate from T90. Vary only phase
and owner quaternion in the script between trials. No input includes
a previous log. Retain sim-32's nine package mounts in order.

The stationary unit is zbv9000 at O = (64,16,96), army 1, Land, scale 1.
Use explicit `CreateUnit`. The headings below give WXYZ. Round the
components once to binary32 and pass them to Lua in XYZW order.
An observed simultaneous sign reversal is equivalent. No other
owner change qualifies. Use a fresh trial per heading, in this order.

| Phase | WXYZ | Use |
| --- | --- | --- |
| level | 1,0,0,0 | Exact axis and rounding control |
| oblique | 4/5,0,3/5,0 | Noncommuting rotations and transformed offsets |
| reserve | 12/13,0,-5/13,0 | Independent negative yaw, keep unmeasured until review |

Use MODL v5 and the V2 half-unit cube with all vertices on root.
Use the independent project encoder in `spec/forms/reproduction/reproduce.mjs`.
All other joints are unweighted. Distances are world units at unit scale.
Let u = 2^-17, v = 2^-19, E = (3u/8,3v/8,3u/8).
Set A = (2,1,-3) + E, B = (1,2,-1) + E, C = A + B.
All these components are exactly representable. Set D = (1.75,-1.125,-0.625),
L = (11.25,-5.375,13.75). Write s = round32(sqrt(1/2)).
Use I = (1,0,0,0) and X = (s,s,0,0).

| Slot | Name | Parent | Local XYZ | Local WXYZ | Cumulative rest XYZ | Rest frame |
| ---: | --- | ---: | --- | --- | --- | --- |
| 0 | root | -1 | 0 | I | 0 | I |
| 1 | axis | 0 | (0,0,5) | I | (0,0,5) | I |
| 2 | direct | 0 | C | I | C | I |
| 3 | zero | 0 | 0 | I | 0 | I |
| 4 | padded | 3 | C | I | C | I |
| 5 | first | 0 | A | I | A | I |
| 6 | split | 5 | B | I | C | I |
| 7 | pivot | 0 | D | X | D | X |
| 8 | tip | 7 | L | I | (13,-14.875,-6) | X |

Encode I rest frames as pitch 0. For X use the full quaternion
inverse bind rule. The normalized pitch maps (x,y,z) to (x,-z,y).
Thus the tip rest position is D + (11.25,-13.75,-5.375).
Check origin and basis round trips within 0.00004 model units.
Require the three C rest transforms to have identical inverse bytes.
The pivot test magnifies small differences by subtracting nearly
equal Y values. A named unweighted point may lie below ground.
It is never a separate physical unit.

## Predictions and alternatives

The table gives exact binary32 results as round-trip decimal numbers
for every slot and phase at all sampled ticks. Root and zero equal O.
Padded equals direct throughout. At level the positive fractional
part of each step is 3/8 of the destination spacing. Both additions
round down. A single addition sees 6/8 and rounds up. The resulting
direct minus split deltas at level, oblique and reserve are respectively
(u,v,u), (0,v,u) and (0,v,0). These predictions came from the
published calculation on authored constants alone.

| Competing explanation | Observation that separates it |
| --- | --- |
| Collapse the two identity rotations and their offsets before the world addition, or use the cumulative inverse bind for these three leaves | Split equals direct. At level keeping the two additions in binary64 until output also predicts equality. This test alone cannot separate those alternatives. |
| An extra identity node alone changes position | Padded differs from direct despite identical local and cumulative offsets. Treat this as a failed control. |
| Normalize the composed pivot rotation as in the last step of T82 before rotating L | Level tip Y becomes 1.1249990463256836 instead of 1.1250009536743164. Reserve gives 1.1249980926513672 instead of 1.125. Oblique alone cannot separate them. A normalized exact quarter-turn gives 1.125 on level. |
| Rotate L by X times owner instead of owner times X, keeping D in owner space | At oblique the tip becomes (80.23999786376953,21.825000762939453,88.7699966430664). Level alone cannot distinguish this order. |
| Drop X, ignore the heading, or use a different forward axis | Without X, level tip Y is 9.5. Ignoring the turn leaves the axis point at (64,16,101) instead of the oblique table entry. |

The pitch alternatives test specific arithmetic paths. A miss alone
does not identify the cause. Even a perfect match cannot resolve all
evaluation orders, idle controller activity or behavior under motion.

## Sampling and admission

Use the verified D2V2 clock U measurement from the same kit and
corresponding process role. Follow the V2 setup in one task from
OnStart. Initialize armies normally in OnPopulate. WaitTicks(5)
must first resume at game tick 5. Log begin, a precision sentinel,
the requested unit and transform, then its actual identity, scale,
origin and orientation at birth. Require all nine names at their
declared indices. Require a live actor at every sample. WaitTicks(4)
must resume at 8. Read the owner and all nine points in slot order
at 8 and after each of four WaitTicks(1) calls through tick 12.
End after the last point at 12. Use GetGameTick on every row.
Expect 55 tagged rows per role. Require the same entity on all
owner rows. Read only this actor by the returned handle.

Log D1V1, tick, phase, event and fields separated by vertical bars.
Use %.9g for all components. Read GetOrientation as XYZW and report
WXYZ. Log both GetPositionXYZ(name) and GetPosition(index) for each
point. Require equality in both calls. The level precision sentinel
in every phase prints 67, 67+u, 19, 19+v, 92, 92+u. These are exact
Lua constants. Nine significant decimal digits suffice for binary32
round trip. Convert the logged decimal to the nearest binary32,
require a valid nine-digit rendering and compare at zero steps of
tolerance. Reject nonfinite or malformed values, precision loss,
unresolved adjacent sentinel values, aliases or unsupported tags.
The two queries share the engine and do not count as separate runs.

Run the normal isolated local server to beat 32 at speed 10, then
its untouched replay at focus -1. Require identical input identities,
effective reads of the new mesh and scenario, qualified clock,
representative warning review, no new fault, all 33 live states,
scheduled check, outcome accounting and role agreement. Preserve
all tail rows separately. Only the precise V2 pre-begin SessionInit
exception with the matched unrelated same-kit same-role control can
qualify. Record it explicitly. Keep every attempt and all raw data,
paths, binaries and receipts private.

Stop progression at the first missing, duplicate, late or changed
row, control failure, warning left unexplained, setup or read fault,
state or check difference, or any contrary prediction. Preserve the
first discrepancy and the complete evidence. A failed setup or
precision check cannot settle the arithmetic. No retiming, fitting,
slot substitution or relaxed tolerance is allowed. Compare the raw
server and reader logs independently before advancing. Open reserve
only after level and oblique pass unchanged. Test an unrelated
independently authored actor separately before considering any
correction. No such correction belongs to this experiment.
