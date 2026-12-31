# T511 · Installed sim-108

Use the [build receipt](../../../reproduction/sim-108.md) and the
[paired runner](../../../../tools/differential/README.md). Verify the
Historical manifest and use the same engine, commands, scripts,
recordings, seeds, settings and maps on both editions. Disable overlays.
Retain [T502](../T502/README.md) and add the 32 hull and 28 aircraft
cases from [T503](../T503/README.md) and [T507](../T507/README.md).
All 866 pairs agreed on behavior common to the ordinary and observed runs.

## What changed

All [1,732 recordings](recordings.tsv) match the reference on live
states, computed checks, views, ordered entries and observations through
the requested cap. Sim-107 passed 1,714 live comparisons and 1,705
ordered comparisons on these same inputs. No live or ordered comparison
regressed.

* The [first unequal live states](changes.tsv) on aircraft loss had
  occurred at beats 19, 31 and 39. The 18 failing recordings recovered
  4,108 states and views, 130 checks and 348 script markers. The ten
  passing aircraft controls retained agreement.
* Nine ship recordings already matched on live state. The restored
  action bindings resolve their 38 [unequal markers](first.tsv). All 32 now match
  the observed waterline behavior.
* Across both groups the [comparison](comparison.tsv) clears 16,316
  unequal ordered entries and 135 unequal point readings.

## Comparison boundaries

The runs cover 810,176 states and views, 17,788 scheduled checks,
10,770,278 ordered entries and 6,129,523 script markers. Ten reports
are absent in the stored recordings. Each corresponding computed check
agrees. The bounded trials do not establish complete game outcomes.

Of the 24 strict sim-107 passes, 21 remain. Two [cases](changes.tsv)
gain strict agreement. Three lose it because of [extra views and
entries](tails.tsv) after the cap. UAL0303 cargo first differs at
522 and URA0104 at 517 after a cap of 500. The UAB2205 firing run
first differs at 222 after a cap of 200. Across all inputs, post-cap
differences total 11,952 views and 95,460 entries. The state and
check streams agree beyond the cap as well. Only 23 recordings meet
the strict test including stored reports and every stream through shutdown.

## Roster coverage

The [operation register](operations.tsv) counts 6,133 applicable
operations across 675 IDs. The suite exercised 605 IDs. It matched
2,309 operations, left 100 blocked and 3,724 untested. The
[structural comparison](sim-108.json) groups 364 unequal or unavailable
paths by 305 first differences. T246 loaded ten models with 18 of
those groups. Another 124 observed action paths have channel differences.
These are candidates for targeted tests.

## Air transport

The [69 distinct ordinary recordings](unique-ordinary.tsv) matched
31,809 live states and views, 690 checks, 387,534 ordered entries
and 546 markers. The [20 observed runs](verified-totals.json) matched
4,385 sampled poses and 72 projectile births. No retries were needed.
These checks cover the measured landings, mixed loads, releases and shots.
