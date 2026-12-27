# T84 · L01 reduced the idle distance and restored no entries

Both [L01 selections](location.md) leave the URL0402 key
`e_5000000e` different from R at 5–60 and 61–62. All other ordered
entries agree. That leaves 56 of 17,102 live entries and 2 of 1,278
later entries different in each run. The [state and view differences](location-differences.tsv)
cover the same beats. Placement at the second heading, the reserve
and promotion remain closed.

| Prior → candidate | Live values changed from prior | Later values changed from prior | Computed 50 vs prior |
| --- | --- | --- | --- |
| 02C → L01 | 13 at 5–13, 27–28 and 41–42 | 0 | Equal |
| 02CD → L01D | 56 at 5–60 | 2 at 61–62 | Different |

Every direct [change](location-keys.tsv) was a third value.
`prior` and `current` each compare to R. `direct` compares them to
one another. There were no losses. Both arms preserved computed
check 0 and differed from R at 50. Only 0 had a stored report on
final3, so all five readers exited 0 with zero reported mismatches.

## Idle observations

At the [qualified tick 8](idle-findings.md), the difference from R
in owner-frame position was large for 02C and small for L01 and
L01D. Large means 1 to under 10 world units and small means 0.00001
to under 0.001. The angle remained nonzero and below 0.001° in all
three. There was no 02CD observation. The [activity records](location-activity.tsv)
match the earlier histories through 60, including the disabled object,
move acceptance at 9 and pending URL0402 order. URL0001 supplied
events only. The scale control reproduced the earlier 02C samples
and added one positive finite scale after qualification.

## Audit

The [five passes](location-passes.tsv) used the pinned final3 inputs.
GR selects the generated model alone and GG adds the unchanged walk.
Actual reads and staged file hashes agreed. Each observer matched its
ordinary [five files](location-streams.tsv) byte for byte through
shutdown, including all 5,334 registrations. The scale pass matched
[02C](../T76/interventions-streams.tsv). Each pass retained eight
ordinary warnings, one traceback, no script errors, no crash and no
natural end.

An initial checker expected over 100 observation lines. The
transition format emits 14 markers for this field. The corrected
check verified the complete event histories and scale line on the
preserved files. Run `node --test location-evidence.test.mjs` here
to verify the screened evidence.
