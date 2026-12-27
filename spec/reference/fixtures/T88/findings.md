# T88 · Constant tracks on final1

**No trial restored a reference update or lost a match.** Keep the
sim-32 clips. All five [diagnostics](README.md) changed entries, and
every changed entry took a value different from both controls.
E and F interacted. D and the EF pair affected disjoint keys.

## Paired controls

The retained [T76](../T76/identity.md) R1 and C1 files represent R
and C12. Both [T85](../T85/ordinary-findings.md) sim-32 readers and
both new S32 controls matched [N1](../T80/streams.tsv) across all
five files. Entry keys and order agreed through view 73.

Direct comparison resolved all [T87 open rows](../T87/attribution.tsv).
C12 and sim-32 agreed on **288 live and 78 later** values, including
110 / 26 each in D and EF and 68 / 26 in PQ. The only C12 entries
differing from sim-32 were the 56 / 11 G rows already restored to R.
Their state and view streams differed from 5 through 71.

## Changed entries

Counts show live beats 0–60 / later beats 61–73. All trials kept
the 14,559 / 3,707 prior matches among 15,530 / 3,938 updates.
The [coverage table](coverage.tsv) separates the remaining rows.

| Trial | D third values | EF third values | Retained differences | States and views differing from S32 |
| --- | ---: | ---: | ---: | --- |
| S32 | 0 / 0 | 0 / 0 | 971 / 231 | None |
| D | 185 / 46 | 0 / 0 | 786 / 185 | 5–72 and 5–73 |
| EF | 0 / 0 | 94 / 0 | 877 / 231 | 5–37 |
| DEF | 185 / 46 | 94 / 0 | 692 / 185 | 5–72 and 5–73 |
| E | 0 / 0 | 107 / 0 | 864 / 231 | 5–45 |
| F | 0 / 0 | 95 / 0 | 876 / 231 | 5–37 |

Across the shared output DEF reproduced D on every D row, EF on
every EF row and S32 everywhere else. Four groups retained every
difference, A with 224 / 44, HIJKL with 186 / 39, PQ with 110 / 26
and BCN with 100 / 35. D left four later target values
unchanged, one at `e 50000005` and three at `e 00000083`.

On 93 live rows E, F and EF each produced a distinct third value.
On `e 00000061` at 37 both singles differed and EF returned to S32.
On 13 more rows only E changed. On `e 50000006` at 35 F matched EF
and E matched S32. The [intervals](effects.tsv) list all changes by
lane, hexadecimal ID and inclusive beat. Each column groups equal
third values on that row. Unlisted passes matched S32.

## Boundaries and verification

All eight new [readers](readers.tsv) matched check 0 and disagreed
with the stored report at 50. Each exited 1 with one mismatch, eight
other warnings, one traceback, no crash and no natural end. States
5–72 and views 5–73 differed from R. At check 50, state and view 60,
state 72 and view 73, E, F and EF matched S32 while DEF matched D.
The full D and DEF state and view streams differed on 5–37.

Series 01 D (D74) emitted one extra view at 74 with 151 entity and
135 unit updates. Series 02 D repeated its complete state, check and
registry files and the exact prefixes through view 73 and entry
19,468. Use series 02 for full comparisons. Keep the extra output
outside paired counts.

Each [selected clip](clips.tsv) had one read from the diagnostic
layer and each unselected clip one from sim-32. The 102 residual
operations, 108 spawns and 5,334 registrations agreed with the prior
controls after accounting for source. F alone shared a receipt hash
with the earlier F-labelled readers. The read sources distinguish them.
Relative to series 82, only series 01 S32 and D added a metadata
request among new trials, on the previously observed meshes name.

Run `node --test evidence.test.mjs` here to cross-check the tables.
[Stream hashes](streams.tsv) cover native bytes with CRLF. Live
prefixes end at 60. Coverage hashes retain ordered lines for D, EF,
fixed G and their complement. Open is a separate overlapping selection.
Reader operation hashes use sorted map, read, open, list and listed
rows with LF. Lowercase names use forward slashes. Replace the package,
field, reader and residual roots with `pkg`, `map`, `local` and `res`
respectively. Merge both residual sources only after checking origin.

These short FAF 3840 results leave the controller mechanism and active
factory behavior open. They establish no match outcome or service result.
