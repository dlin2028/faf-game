# T83 · Why the ship controls stayed unchanged

**All four static terminal designs differed on 224 live updates and
44 later updates** on the initial field. Q03 placed all four disabled
objects at the measured XYZ values at tick 8. Every direction still
differed. By tick 43 the front X coordinates were three binary32
steps too high and the rear X coordinates were four steps too low.

## What ran

The [eleven pairs](flight-records.tsv) use the same pinned FAF 3840
[inputs](flight-inputs.tsv) and the [T78 observation method](../T78/README.md).
R denotes the reference and S31 the existing independent model.
Q01 changes only its front pair, Q02 only its rear pair and Q03
both. The [models](models.tsv) regenerate from the [fixed-field
recipe](proposals.mjs), applied to [sim-31](../../../forms/editions.md).
Each terminal is unweighted and has no child. Each rest rotation is
the full local quaternion since its rest parent has zero pitch.
The prediction adds operating pitch to the parent after reading the
independent model. It reproduces all 84 post-transient observations
of its four objects over seven independent-model cases. This is a
check on our calculation of the measured public values only.

| Field | Starting position and heading | Model selections | Readers |
| --- | --- | --- | ---: |
| Fixed | (32,12,176) at 0° | R, S31, Q01, Q02, Q03 | 12 |
| Near | (10,12,222) at 0° | R, S31 | 4 |
| East | (11,12,222) at 90° | R, S31 | 7 |
| West | (9,12,223) at −90° | R, S31 | 4 |

The [original protocol](README.md) covers the fixed case. The
[additional headings](offset.md) test S31 and its simplifying assumptions.
The [screened readings](flight-observations.tsv) retain only ship 81
and its four disabled objects at four ticks, 220 observations in
all. The original observer also checked two existing factory subjects.
Its 28 observations per reader include those eight other readings.
At 5 the four objects reported origin and identity. From 8 on the
ship's values matched within each field and both relationships held.

## Report and tail accounting

Every complete plain and observed pair agreed across state, checks,
views, ordered entries and 5,334 registrations. There were 73 states,
74 views, 15,530 live and 3,938 later entries. Two fixed Q03 observed
attempts and the first east R observed attempt produced 75 views.
The first east S31 plain attempt produced 76. Each extra view had
286 entries. Those four attempts matched their own accepted files
through the shorter length and agreed on state, checks and registry
in full. They are excluded from full comparisons. Both ordinary east
R attempts agreed in full. All 27 attempts remain in the record.

All readers reproduced check 0. Only the fixed R readers reproduced
the original report at 50 and exited 0. All others exited 1 with the
single mismatch. That comparison uses the original recording even
after changing the field. For each change compare against the R
reader for that placement. S31 differed at 50 on all four fields.

The [field totals](flight-effects.tsv) and [ordered changes](flight-deltas.tsv)
show no new mismatches on previously matching keys. In each fixed
single-pair trial 112 live values on the selected pair changed to
a third value and 112 retained their S31 differences. Together they
changed all 224. No proposed terminal restored an ordered entry.
Live states and views differed on 5–60, plus 11 of each later.

## A separate obstacle in the X coordinate

Consider only the third object at tick 8. Keep the independent S31
parents and operating pitch. Both the fixed and near ships have
identity orientation. All earlier links have zero lateral translation
and at most an X rotation. The parent world X is therefore the ship
X exactly. Any constant terminal translation gives a single lateral
increment d, followed by binary32 rounding of ship X plus d. No
assumption about the original file layout is required.

| Field | Ship X | Measured object X minus ship X | Half a binary32 step |
| --- | ---: | ---: | ---: |
| Fixed | 32 | −0.108154296875 | 2⁻²⁰ |
| Near | 10 | −0.1081562042236328125 | 2⁻²¹ |

Even allowing ties at both endpoints, the intervals for d are
separated by 2⁻²¹. A lone translation at 17 cannot reproduce both
public readings. The independent [direction exclusion](direction.md)
also applies to all four constant terminal rotations on these parents.

Run `node --test flight.test.mjs direction.test.mjs` here to rebuild
the four models, verify the observations and check the two exclusions.
The result is specific to this control chain and arithmetic. It leaves
other independent mechanisms open. It does not establish causality
for all state differences, active firing behavior, service play or a
complete match.
