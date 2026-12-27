# T82 · A shared support preserved five carrier placements

K07 matched all five files from the corresponding FAF 3840
reference at **all five placements**. Each earlier isolated S31
substitution had 56 different live updates for the inactive weapon
and 19 for the attached aircraft. K07 restored those 375 entries
without changing another live or later entry. The aircraft moves
with the carrier. The inactive weapon has the carrier as both
parent and launcher. This trial cannot establish the behavior of
an active weapon or the full provider.

## What changed

Each cell counts individual ordered updates different from that
placement's own reference, including ticks 0–60. Each comparison
uses one ordinary reader. A dash means that pairing was untested.

| Single substituted model | Fixed | East | Oblique | Turn | Left |
| --- | ---: | ---: | ---: | ---: | ---: |
| S31, earlier carrier | 75 | 75 | 75 | 75 | 75 |
| K01, downward control | 75 | — | — | — | — |
| K02, aft control | 75 | — | — | — | — |
| K03, both | 75 | — | — | — | — |
| K04, [direct correction](trim.md) | 0 | 74 | 73 | — | — |
| K05, [shared support](support.md) | 75 | 19 | 19 | — | — |
| K06, [binary32 correction](rounded.md) | 0 | 12 | 5 | 8 | — |
| K07, [shorter aft displacement](aft.md) | 0 | 0 | 0 | 0 | 0 |

K01 changed just the 56 weapon updates. K02 changed just the 19
aircraft updates. Neither change alone restored an entry. K03
changed the union of the two sets. K04 restored both at the fixed
heading, but continued to differ on the [east and oblique placements](reserve.md).
K05 resolved every moving weapon update while losing the fixed case.
K06 kept the advantage under rotation, recovered the fixed case and
localized the remaining differences to the aircraft. At +142°,
eight live updates still differed even though check 50 agreed.
Oblique also passed check 50 with five different live updates.

The [consecutive samples](precision-samples.tsv) explain why the
sparser observation was insufficient. Between ticks 43 and 60,
K06's aircraft differed from R in six X coordinates and one Z on
the east turn, and in three Z coordinates on the oblique turn.
Each value was low by one binary32 step. The union of the tick
immediately before each measurement and its own tick coincides
with all 17 different live updates. Both positions and orientations
of the carrier itself agreed throughout. The forward calculation
predicts the earlier misses and the corrected positions exactly.

Only the −74° left placement was new after K07 was frozen.
It used (44,16,53) at tick 5. K07 preserved all 15,036 live entries,
3,830 later entries, 73 states, 74 views and two calculated checks,
as well as the registration order. Every other K07 pair had those
same counts. The new script deliberately changes the starting state
of the test field. At each of the four modified placements the
reference itself disagreed with the original recording at 50.
The reported exit of 1 there is expected. Check 0 agrees on every
pass. Only the original fixed script tests the recorded check 50
without a placement change. None of these forced stops measures a
natural outcome.

## Controls and evidence

* [Inputs](flight-inputs.tsv) identify the private recording, reader,
  field and scripts. The [model ledger](models.tsv) includes the
  preexisting sim-31 bytes. The older sim-30 provider has that same
  model. Each ordinary or observed comparison used the same T76
  reader and retained packages. R used the read-only reference.
  The others each served exactly one replacement model. Each had
  9,659 package operations and 104 successful operations split
  between the reference archives and the one substitution. The
  5,334 registrations retained their T02 order.
* [67 reader records](flight-records.tsv) cover 28 placement and
  model combinations in both modes. Ten passes produced a different
  number of shutdown views. Two ended at 72, six at 74 and two at
  75, instead of 73. Each retained the expected live prefix and
  was repeated. One additional ordinary reference repeated a full
  oblique result. Every accepted pair matched all five files byte
  for byte. The eight common warnings include the earlier headless
  preferences fault with one traceback. Every mismatch added one
  warning. No new script fault appeared.
* [280 observations](flight-observations.tsv) keep the actual
  decimal gameplay IDs. At tick 5 the disabled weapon is at zero.
  At 8, 43 and 50 both parent and launcher are 83. The first observer
  queries aircraft 125 only at 43 and 50.
  The [five additional readers](precision-records.tsv) use the
  [consecutive observation protocol](precision.md). The oblique
  reference added a shutdown view on its first pass. Its repeat
  matched all five files from the ordinary run.
* [Effects](flight-effects.tsv) compare complete runs with their
  own reference. [Differences](flight-deltas.tsv) list all changed
  live beats per object. Restored values now agree with R. Retained
  differences still equal S31. A third value differs from both.
  Introduced differences affect previously matching rows. All
  records use native file SHA-256. Observation digests use T78
  OBJECT and WORLD rows after stripping the log prefix through
  the space after T78, with one LF after each row.

Run `node --test 'spec/reference/fixtures/T82/*.test.mjs'` from the
repository root. The [design tests](design.test.mjs) regenerate all
proposals, verify the inverse binds and compare every unaffected
control, vertex and index. The [flight tests](flight.test.mjs)
reconstruct the world observations with the [engine arithmetic](frame.mjs)
and check the table relationships. The [startup](start-findings.md)
and [combat](attack-findings.md) studies also retain K04's failures.
A [combined installation test](../T80/README.md) is a separate step.
