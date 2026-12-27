# URL0001 under the two T39 delays

**The generated G0 walk alone reproduces every short-delay helper
difference.** The [planned RG comparison](README.md) kept the reference
model and changed just the walk. Both helpers had exactly the same
update values as GG at birth and throughout all 630 short updates.
RR and GR agreed throughout. On the long delay all four selections
agreed on all 642 helper updates. F8 is unnecessary for this effect
on this field. Its separate effect on the primary beam remains open.

| RG against RR through beat 620 | Short | Long |
| --- | ---: | ---: |
| Build order / building / focus | 167 / 169 / 170 | 196 / 198 / 199 |
| Birth / first observation | 170 / 171 | 199 / 200 |
| Different helper updates | 630 / 630 | 0 / 642 |
| Different first helper observations | 2 / 2 | 0 / 2 |
| Different primary beam updates | 118 | 117 |
| Different states and views, each | 431 / 621 | 117 / 621 |
| Mismatched checks | 8 / 13 | 2 / 13 |

The [four-way comparison](rg-groups.tsv) separates the two effects.
From 55 through 171 every selection gave a distinct primary beam update,
state and view on each beat. The checks at 100 and 150 also had four
distinct values. On short, the beam still differed by walk on 172.
State and view split by walk from 172 through 485, including the six
checks at 200 through 450 in steps of 50. Helpers 2 and 3 last
differed at 485 and 483 respectively. No other ordered updates changed.
On long, states and views agreed again from 172 through 620.

Both [schedules](rg-orders.tsv) preserved movement from 53 through
164 with no further move. The two RG [live prefixes](rg-passes.tsv)
agree through 166. Commands were accepted, and the factory and both
helpers appeared together. All ten beam updates immediately before
birth differed on short and agreed on long. Unit events, reported
activity and economy agreed across selections on each recording.
These results do not identify an internal animation mechanism or
justify changing the command timing. The RG control still misses
scheduled checks on both recordings.

## Admission

Rechecked all 24 [T39 delay passes](../T39/passes.tsv) covering RR,
the empty mount, GR and GG. Used the [same reader and G0](../T39/sources.tsv)
and unchanged [recordings and scripts](../T39/inputs.tsv). Screened both
ordinary RG passes first, then the army passes, then the existing
supplemental observer after confirming the two births and absence
from army inventory. Each [attempt](rg-trials.tsv) used a fresh profile.
The trace identified one positive operation on each selected file.
All 5,334 registrations and seven ordinary warnings per attempt matched.
Only the reported check failures added warnings. Each reader returned
status 1 without a crash or natural game end.

Short supplemental attempt 1 matched the ordinary output through 620.
Its views and entries appended beats 635 and 636 after identical file
prefixes, so it failed full-file admission. A fresh repeat with the
same inputs matched all five complete files and repeated the first
observations and activity. All six accepted passes have complete file
agreement with their corresponding ordinary reader.

## Tables

The four letters in each match group refer to RR, GR, GG and RG in
that order, with model first and walk second. Equal letters mean equal
values for that key. First and last delimit the group and can include
gaps. The three named update rows and unit events are subsets of beam
and other. Samples count only [first whole-unit observations](../T39/README.md).

The pass table follows T39. Each live stamp hashes the four LF-terminated
SHA-256 lines for state, checks, views and ordered entries through 620,
in order. Trials separately pin raw files including later rows and the
registration file. Run `node --test rg-evidence.test.mjs` here to check
the public tables. The native recordings remain private. These local
FAF 3840 tests provide no lobby or full-match result.
