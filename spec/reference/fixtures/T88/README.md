# T88 · Which authored root tracks affect the factory groups?

The [recorded results](findings.md) retain the original project clips.

Follow the [T87 comparison](../T87/README.md#proposed-t88-comparison).
Use the unchanged [sim-32 provider](../T85/README.md), unmodified
scfa-re reader and final1 as in T85. Compare to the retained T76 R
and T85 final1 files. Read only independent provider content and
the nine pinned FAF 3840 packages during fresh runs. Leave the actors,
script, map, recording, rules and the original four recordings intact.
No original clips, transforms, paths or controllers may be inspected.

## Test inputs

| Key | Project path below units | Binding | Frames | Seconds as binary32 |
| --- | --- | --- | ---: | ---: |
| D | uel0401/uel0401_aactivate.sca | UEL0401 | 432 | 14.366666793823242 |
| E | ues0401/ues0401_aopen.sca | UES0401 | 91 | 3 |
| F | ues0401/ues0401_aopen02.sca | UES0401 | 93 | 3.066666603088379 |

Regenerate each original project clip from the [edition](../../../forms/editions.md)
and confirm the [T76 hashes](../T76/interventions-files.tsv). For
the diagnostic replace its one authored track's samples with the
constant XYZ and WXYZ tuple (0,0,0,1,0,0,0). Keep the label, root
record, version, exact length, frame count and timing. Verify the
complete file outside the sample ranges. Freeze all three before
the first run. Use a separate isolated folder above sim-32 with
only the selected diagnostic files. Require exactly one positive
read of each selected path from the replacement and each unselected
path from sim-32. Recheck the immutable provider and all native
files. Match the baseline operation names and counts, isolating
metadata-only differences. Keep initial and final file digests.

Recheck sim-32 unaltered. Then test D, EF and DEF. Split E and F
if EF changes any measured output. Repeat a gain in a fresh profile.
Retain each failed attempt and repeat an incomplete run before using
it for full-file comparisons. Use check 0 and the actual stored report
at 50. An exit of 1 can reflect a known disagreement at 50. Require
a full start, identical 5,334 registrations, command record, actor
creation, subject, clocks and fault profile. Keep repeated full
matches distinct from identical live prefixes.

## Attribution

Use the [T87 intervals](../T87/attribution.tsv) marked same_S or
open, keyed by lane, ID and inclusive beat. Require a one-to-one
partition of all reference differences on sim-32. Verify the actual
paired values against the earlier full C12 files as a separate
comparison to resolve the remaining 288 live and 78 later rows.

For each group and all other rows classify agreement with R, recovery
from sim-32, new loss, unchanged difference and a third value.
Separate the live end at 60 from the subsequent reader output.
Also test whether the D or EF value on its own keys equals DEF on
every beat, and whether the untouched complement stays unchanged.
Check full states and views, the ordered sequence, both reports,
terminal samples, extra output and changes outside the intended keys.
One changed digest does not explain which gameplay mechanism moved.

All three constant trials are diagnostics only. Do not use them in
the release. A later design needs independent motion, preserved
controller behavior and release checks. Neither an unchanged digest
nor a change on these short local recordings establishes active
factory behavior, a completed game or service compatibility.
