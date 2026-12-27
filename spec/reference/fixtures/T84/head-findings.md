# T84 · H03 reached the idle position and restored no entries

The [three designs](head.md), alone and with the existing walk,
each left one [differing key](head-keys.tsv) on final2. UAL0401's
`e_50000007` differed from R at every beat from 5 to 60 and 61 to
71. States and views differed on exactly those beats. Each ordinary
playback left 56 of 15,036 live entries and 11 of 3,830 later entries
different. No entry was restored or lost. The release stays unchanged.
No design advances to a second heading, reserve or combat test.

| Selection | Prior | Live values changed from prior | Later values changed from prior | Computed 50 vs prior |
| --- | --- | --- | --- | --- |
| H01 | 01B | 16 at 5–13 and 54–60 | 11 | Equal |
| H02, H03 | 01B | 56 | 11 | Different |
| H01D, H02D, H03D | 01BD | 56 | 11 | Different |

Each direct change was a third value. In the [comparison table](head-differences.tsv)
`prior` and `current` compare to R. `direct` compares the two
selections. All ten [passes](head-passes.tsv) retained computed
check 0 and differed from R at 50. Both had stored reports. Every
pass exited 1 with one mismatch, one checksum warning in addition to
eight ordinary warnings, one traceback, no script errors, no crash
and no natural end.

## Admitted tick 8

The generated scale control matched the [earlier 01B](idle-findings.md)
in all five files and all markers. It added a single positive finite
scale after qualification. Its difference from R was in the medium
class for both distance and angle, from 0.1 to under 1 world unit
and from 0.1° to under 1° respectively.

H03 and the repeated H03D matched the disabled object's position
exactly in the owner's frame. Their angle differences remained
nonzero and below 0.001°. Each [admitted observation](head-activity.tsv)
matched the earlier identity and transition history through 60.
The move was accepted at 9, movement ran from 10 to 48, and the
order completed at 50. H01 and H02 had only ordinary playbacks.

## File coverage

The reader, replay and script identities agreed with the pinned
inputs. Staged hashes and actual reads confirmed GR for the generated
model alone and GG with the unchanged walk. H03 and the repeated
H03D matched their ordinary [five files](head-streams.tsv) byte for
byte, including the tail and all 5,334 registrations. The first H03D
observer lacked view 73 and its 276 entries. Both short files matched
the corresponding prefixes. States, checks and registrations were
complete. The repeat retained the same markers. Only the complete
attempt contributes an idle comparison.

Run `node --test head-evidence.test.mjs` here to verify the tables.
