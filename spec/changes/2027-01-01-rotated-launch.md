# T632 · A satellite launches from a rotated XEB2402

Test whether an unequal mount transform changes the carried satellite
and the native game. Reuse the existing [T402 socket](2026-12-29-satellite-release.md)
and [T462 measurements](../reference/fixtures/T462/target/305-inputs.tsv).
Use installed sim-123 as the initial candidate.

## Setup and measurements

Use the T113 flat field, seed 9821 and limit 110. At tick 5 place
three completed XEB2402 on land at Y 16 in the following order. The
input columns give X, Z and Lua Y and W, with X and Z quaternion
components set to zero.

| Lane | X | Z | Y rotation component | W rotation component |
| --- | ---: | ---: | ---: | ---: |
| 1 | 6 | 64 | −0.5 | 0.8660253882408142 |
| 2 | 6 | 96 | 0.8660253882408142 | 0.5 |
| 3 | 144 | 124 | 0 | 1 |

Hold fire, leave the normal satellite creation and release sequence
in place, and observe actual placement. Preserve the unrotated case.
Compare parent, identity and attachment state for all three satellites.
In the paired probe also measure the structure and satellite poses,
controller time, duration, fraction and rate, script position queries,
and the exact world points along all eight slots on the owner and slots
0, 1, 7, 11 and 17 on the satellite.

## Isolation

Start with the parent chain 0 → 4 → 5 while group 305 is active.
Preserve root and the existing group 305 track on 4. Replace only
binding 2, Attachpoint01 on 5, with the measured 51-frame
[slot 5 values](../reference/fixtures/T462/target/305-values.tsv).
Check parent, selector, scale, rest and track identity against the
retained XEB2402 provider. Verify fractional time, the transition
from 304, the active carried interval and release. Report additional
effect point differences separately. Do not infer effect operations
from samples alone.

Require the ordinary recording to expose the first unequal state
independently of all probe readings. Check each of the 111 live states,
scheduled reports, views and ordered entries. Repeat both configurations
on the same installations after changing the measured slot.
Record the first unequal marker and its inputs when present.

## Effect controls and independent arms

The measured effect selections include slots 1, 3, 5 and 7. Use
the [T632 inventory](../reference/fixtures/T632/controls.tsv) and
[functional values](../reference/fixtures/T632/channels.tsv) to test
the other three paths. At group 304 keep the 101 frames and duration
word `40555555`, replace slot 1 at binding 0 and append slots 2 and 6.
In group 305 preserve the 51 frames and duration word `3fd55555`.
Append slots 1, 2 and 6 after the existing channels. Slots 3 and 7
inherit from 2 and 6 and have no track. Retain the earlier model and
all unrelated track indices.

Compare four arms on the same recording pair. Keep the initial
candidate. Test 305/5 alone, the six other channels alone and all
seven together. Distinguish the first unequal state at 43 and
the failed check at 50 from earlier point differences, additional
output after playback and observed effects. Check each of the three
lanes separately.
