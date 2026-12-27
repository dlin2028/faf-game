# T131. Moving a hydrocarbon site left both build signals in place

All 11 admitted Ferryman Steps games gave the same two observed
`T1EnergyProduction` placements with a builder, two numeric location keys
and a nil third key. **Home 5 returned that shape at tick 127 and home 2
at tick 131.** No other home did. Each server and ordinary reader logged
two target faults and four build warnings. The [calls](calls.tsv) identify
brains. The [warnings](roles.tsv) identify neither a brain nor a tick.

## Predictions

The [planned rules](method.md) scored as follows. Exact per-home call
counts, home sets, total call counts, fault counts and build-warning
counts gave the same verdict in each row. [All scores](predictions.tsv)
retain those comparisons separately. EE18 and DD63 restrict the predicted
homes to 2 and 5. No other home supplied an extra event in either roster.

| Rule | U | EE18 | DD63 | Counterexamples |
| --- | ---: | ---: | ---: | --- |
| Farther than 102 from hydrocarbon | 2/5 | 2/3 | 2/3 | H2 on all three rosters, plus U-H3 and U-C3 |
| Farther than 170 from center | 4/5 | 3/3 | 3/3 | U-C3 |
| East of 409.6 | 4/5 | 3/3 | 3/3 | U-E5 |
| Unchanged homes 2 and 5 | 5/5 | 3/3 | 3/3 | None |

[H2](geometry.tsv) reduced home 2’s nearest hydrocarbon squared distance
from 10,480.5 to 10,166.5. H3 raised home 3’s from 10,208.5 to 10,606.5.
The U results contradict every fixed greater-than cutoff between the
original groups. They leave open other resource effects and AI decisions.

## What changed

All [samples](samples.tsv) at tick 55 had exactly the expected 42 mass
and three hydrocarbon centers, before the first build choice at 59.
A measured center cannot establish whether a player could use it.

Each 00 control matched its T128 live history and T129 call sequence.
The following [differences](differences.tsv) use each roster’s new 00
as the base. AI selections stayed fixed within rosters.

* H2 and H3 changed only live state 0 on every roster. All five check
  values and every observed call matched.
* C3 and E5 changed all 234 live states and checks at 50, 100, 150 and
  200. Each changed the input position on 432 permission calls and
  one land-factory placement at tick 59. E5 also changed the input
  position on home 5’s energy placement at tick 127. Every return matched.

All 11 [recordings](recordings.tsv) differed from their comparison files.
[Report delivery](reports.tsv) changed in 40 of 55 comparisons and eight
digest values changed. All beat-zero reports preceded advancement. Three
other reports arrived at exactly their beat, outside the native comparison
window. These were U-C3 at 100, U-E5 at 150 and DD63-H2 at 200.
The independent check compared every payload.

## Admission and limits

The first two [attempts](attempts.tsv) remain refused. An unexpected
[native diagnostic](diagnostic.md) stopped the first after one server.
The second rejected [tied mass distances](ties.md) before its legacy
reader ran. Its two readers each returned 250 states.

The third plan used 34 separate input trees. For each recording the
readers matched every state, including the extra reader states, all
five checks, warning sequence, selected AI and 5,334 registrations.
All three U-00 readers returned **245 states** through beat 244,
including 11 beyond the live cap. Both instrumented readers agreed on
all 4,566 calls. Each resource check retained the query order and broke
distance ties in save order on a separate copy.

The tests cover this FAF 3840 setup through beat 233. They cannot locate
the faulting operand, establish an AI threshold, decide a game outcome
or establish compatibility elsewhere.

Run `node --test evidence.test.mjs` here to recount the screened tables.
A dash indicates an empty set or an inapplicable field. Changed indices
are beats or one-based call numbers, with inclusive ranges marked by
two dots. The private checker also exercised [36 refusal cases](refusals.tsv).
Raw query coordinates and logs remain private.
