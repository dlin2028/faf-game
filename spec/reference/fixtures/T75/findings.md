# Two attachment changes restore one creation recording

On the unchanged [T06 final4 recording](../T06/runs.tsv), the C32
design with the rest of sim-30 recovered **all 73 state samples,
both scheduled checks and every entry in 74 views**. The 5,334
registration keys stayed in order. Both embedded reports agreed.
The known live interval ends at 60. The reader continued through
state 72 and view 73. The test ended by forced stop and provides
no match result.

The new design **still differs at other placements**. On the
reserve field both computed checks agreed with that field's control,
yet 23 individual state samples differed. A reader that checked only
the two scheduled values would have missed every difference.

## Independent controls

The [T74 substitutions](../T74/findings.md) identified two independent
inputs. The [world observations](positions.tsv) in this trial use
the public positions and orientations of separate entities. At tick 5 the
script still sees the disabled beam at the origin before the placement
update. At tick 50 the generated helper chain differs in orientation
despite matching world positions. The beam differs in both position
and orientation. Its launcher is the same in both runs.

| Trial on the unchanged field | Differing updates through 60 | Complete file equality |
| --- | ---: | --- |
| S30, previous version | 168 | T74 F |
| C02, helper only | 56 on the disabled beam | T74 A |
| C20, beam only | 112 on two attached units | T74 B |
| C09, C12 and C32, both changes | 0 each | T74 R |

All comparisons cover the five measured streams. C01 reverses the
pitch change. C03 changes just the scalar of the C02 coupling.
Neither cleared the factory differences. C06 through C08 got close
to the target position but retained 56 differing beam entries through
60. The [trial designs](recipes.md) preserve the authored vertices,
indices, weights, labels, parents and clips. A change in the turret
pivot can still change movement. No visual or firing test follows
from this idle placement result.

## New locations

The [first eight turns](turns.md) influenced C09 and C12. Count
every one as development data. The [second field](validation.md)
was independent for those two designs. It informed C32. Only the
[reserve](reserve.md) was independent for C32.

| Design | First eight | Second eight | Reserve |
| --- | ---: | ---: | ---: |
| C09 | 3 | 1 | Untested |
| C12 | 8 | 3 | Untested |
| C32 | 8 | 8 | 5 |

Each count requires the full public position and quaternion of the
beam to agree as binary32 at the observation. C32 also agreed on the
entire first and second field streams. On the reserve, the X component
was one binary32 step lower at ticks 18, 25 and 46. All other components
agreed. The [changed entries](state-deltas.tsv) were exclusively the
disabled beam at beats 12–26 and 40–47. None overlapped the scheduled
checks. Each turn script changes gameplay. The second embedded report
belongs to the unmodified script. Every modified field disagreed with
that report, including the original-data controls.

## Verification

The [run table](runs.tsv) contains 23 comparison pairs. Each row covers
one pass with an observer and one without. The two plain fixed baselines
reuse T74 R and F. In each pair the five listed files were byte-identical.
The state columns split differences through 60 from later states. The
view and entry counts include all later output. First and last refer
to state samples. All 88 residual data operations used the assigned
provider. All passes had eight common warnings, including the startup
failure to call `GetPreference` in the empty preference environment.
A failed recorded check added one warning and exit code 1. The placement
logger introduced no additional fault.

Use the [script hashes](fields.tsv) with the other [fixed inputs](../T74/inputs.tsv).
The [mesh hashes](models.tsv) identify the designs used in each trial.
The [observations](positions.tsv) print WXYZ orientations after the
XYZ positions. Each field's R rows include shared parent controls.
Use the [procedure](README.md) to repeat the experiment privately.
From the project root run the following checks on the screened data.

```text
node --test spec/reference/fixtures/T75/design.test.mjs spec/reference/fixtures/T75/evidence.test.mjs
```

They rebuild the ten proposals using the independent sim-30 description
and encoder. They check the T74 controls, complete comparison identities,
changed intervals, scheduled reports and placement counts. Original
installation data, game executables and recordings stay outside the
published tests. The results show what the candidate achieved on these
fields. The other three creation recordings, combat and full multiplayer
agreement require separate evidence.
