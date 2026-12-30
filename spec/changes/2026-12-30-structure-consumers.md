# Static structure effects and beam endpoints

T457 tests the normal creation callbacks for five structures. Use the
[paired simulation procedure](2026-12-29-differential-tests.md) on the
pinned FAF 3840 T113 case 40 flat field with match seed 9821 and two
armies. Use the [model roster](../v2/attachments/roster.tsv) and its
[signed control rows](../v2/attachments/controls.tsv). Keep a declared
attachment, a model load, a sampled frame and a confirmed callback distinct.
The [T457 controls](../reference/fixtures/T457/controls.tsv) give all 92
rest and scaled local frames and the first unequal ancestor on sim-100.
The [ordered requests](../reference/fixtures/T457/consumers.tsv) give
selectors, slots and effects, including calls that may bypass a hook.

## Placement and paths

Generate the `structure` family with
`node tools/differential/main.mjs plan --family structure --out <new-directory>`.
Hold both starting commanders on fire state 1. At script tick 5 create
the following complete army 1 structures in order on Land at (X,16,80)
with identity XYZW (0,0,0,1). Issue no orders. Keep both the ordinary
and the observed run through completed beat 100. End the marker stream
at script tick 99 and forward later calls without observing them.

| ID | X | Scale bits | Signed root WXYZ bits | Leaves under slot 0 |
| --- | ---: | --- | --- | --- |
| URB1301 | 64 | 3db851ec | 3f7fffff 33800000 00000000 00000000 | 1–36 lights |
| UAC1101 | 96 | 3e0f5c29 | 3f7fffff 33b504f3 00000000 00000000 | 1–14 beam ends |
| UEC1501 | 128 | 3dcccccd | 3f7fffff 33b504f3 00000000 00000000 | 1–11 smoke |
| URC1501 | 160 | 3dcccccd | 3f3504f3 bf3504f3 00000000 00000000 | 1–12 smoke |
| XSC1101 | 192 | 3d4ccccd | 3f7fffff 33b504f3 00000000 00000000 | 1–14 beam ends |

All five roots have zero translation and no parent. Read each local
XYZ and WXYZ by model and numeric slot, keep the existing signed local
rotation, scale the unscaled offset once, and compose from root to leaf
in the body frame. Resolve names by exact case. In particular, repeated
labels on UAC1101 and XSC1101 have separate scales. Preserve the
[URB1301 targeting controls](2026-12-29-movement-release.md#t309-urb1301-target-selection)
at 37–40. No clip or additional active controller has been identified
for these leaves. Compare the creation instant separately from each
settled poll. Keep animation, damage and destruction paths outside the
coverage of this creation test unless observed.

## Call and frame observations

In the observed arm install public emitter and beam hooks before import
and population. A constructor may dispatch before the caller has its
unit handle. Identify owners during the call, then verify them against
the completed spawns. Observe CreateAttachedEmitter, CreateEmitterAtBone
and AttachBeamEntityToEntity. Pass every call through exactly once with
all arguments and results, including unrelated units.

Keep the script tick, call ordinal, operation, army, effect, owner,
selector type and exact selector value. At entry sample the effect owner
or both beam owners in source then destination order. Read the body
world XYZ and Lua XYZW orientation reordered to WXYZ. For each endpoint
observe root then leaf in world XYZ and signed forward. Read a valid
named point separately from its numeric route. Numeric root 0 is one
point. Preserve special and missing requests without assigning a name
or fabricating coordinates. Check the negative `Floatation` name after
spawn. At each creation return and at ticks 6 and 10 poll each body and
every listed point, including 0, in ascending slot order. Round-trip all signed
binary32 components including negative zero. A forward vector does not
measure roll. Keep derived rotations separate from observed WXYZ.

The screened setup predicts 36 named lights, 12 beams on each of the
two beam structures, 11 UEC1501 smoke requests and 24 URC1501 requests.
Keep repeated requests and separately count any numeric calls. A slot
coinciding in space with a selector is insufficient to establish a
binding when the selector is missing. Preserve the measured callback order.

* URB1301 has six ambient emissions at numeric 0 before its named
  BlinkyLight01–36 calls. The first six named slots are 6,5,3,4,1,2,
  then 7–36 in order. The emitter offset (0,0,0.01) is independent
  of the signed rest frame. Report unobserved cached calls separately.
* Each beam structure connects Energy_Beam_01 to 02 through 07 in turn,
  then 08 to 09 through 14. Both endpoints use the same actor.
* UEC1501 requests the left then right names with the first nine
  using smoke_01 and the last two smoke_02. Keep `Smoke_Left_05`.
  URC1501 requests five left, five right, then two center labels.
  Each uses ambient_01 then ambient_02 before advancing.

## Comparison

Check placement, registration, actual model reads, ordered calls, both
ends of each beam, scheduled checks, states, views and ordered entries.
Keep the first unequal tick, field, operation, entity and path. Expose
missing or reordered effects, a changed destination, a changed root,
a signed one-component change and a truncated probe. Credit a consumer
only after comparison of the two arms establishes that observation
preserves live behaviour. Report any differing frame separately from
an ordinary replay divergence. A silent hook leaves those calls unobserved.
The five structures and this fixed placement are the scope of this test.

Run `node --test tests/differential-structure.test.mjs`. The
[script pins](../reference/fixtures/T457/pair/native.tsv) identify both
writers. Join [observed endpoints](../reference/fixtures/T457/pair/dispatch.tsv)
to the ordered requests by ID and actor sequence. Join the
[sampled frames](../reference/fixtures/T457/pair/stages.tsv) by ID and
slot. Event offsets are zero-based. Body WXYZ, point XYZ and forward
were read directly. Reproduce point WXYZ by composing each scaled local
against its measured body or composed root using
[V2 composition](../v2/evaluate.mjs). This is a prediction independent
of whether a beam handle exposes a transform.

The [reference pair](../reference/fixtures/T457/pair/T457a.md)
observed all 101 operations before the corresponding spawn returned.
The 125 endpoints include six numeric root calls and 119 named points.
All 520 numeric samples agree with the static composition. No action
read was seen for these models. The two arms agreed through beat 100
on 101 states, three checks, 101 views and 1,412 ordered entries.
