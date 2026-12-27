# T82 · K04 in the seven carrier attacks

K04 preserved all 1,882 whole-unit samples from both earlier controls.
Six recordings matched the FAF 3840 reference through beat 360.
**Westorder still failed checks 300 and 350.** Its one changed entry
first differed two beats after the order. The observations do not
identify the cause of that change.

## Live comparison

Each count uses one pass per case. All seven whole-unit observers
reproduced the corresponding ordinary live streams. The [readers](attack-readers.tsv)
cover states and views 0–360, eight checks 0–350 every 50 beats and
40,609 entries in native order. Every entry key remained in place.
The [differences](attack-differences.tsv) count rows unequal to each
baseline. Control 4 and K04 differed at all 2,492 updates of
`e 50000000` from beat 5 through 360 across the seven trials.

| Against the recorded reference | Control 4 | K04 |
| --- | ---: | ---: |
| Changed entries, all on `e 50000000` | 2,492 | 78 |
| Changed states and views, each | 2,492 | 78 |
| Failed checks out of 56 | 49 | 2 |
| Changed whole-unit samples | 0 | 0 |

In westorder, K04 agreed through 281, differed on 282–301,
agreed at 302 and differed again on 303–360. The [intervals](attack-spans.tsv)
show the same pattern as the state and view differences. Each of the
78 updates was distinct from both controls. The [two checks](attack-checks.tsv)
also had three distinct values. Both westorder readers exited 1 with two
mismatches. The other twelve exited 0 with none.

## Whole units

The [observations](attack-outcomes.tsv) match the
[T24 outcomes](../T24/attack/outcomes.tsv), including all
[298 health records](../T24/attack/health.tsv) from initial health
through removal and all [13 creation groups](../T24/attack/projectiles.tsv).
The no-target trial had no projectile creation entries from 220 onward.

| Target | First health loss | Zero HP | First removed | First removed in order trial |
| --- | ---: | ---: | ---: | ---: |
| Center | 226 | 272 | 286 | 286 |
| Ahead | 225 | 271 | 291 | 291 |
| West | 234 | 282 | 299 | 296 |

Only the west target could receive the scheduled order at 280. First
loss and zero HP were unchanged in the order trials. The samples
cannot assign a hit to a specific weapon.

## Measurement boundaries

The [protocol](attack.md) reused the seven [T24 recordings and fields](../T24/attack/scenes.tsv)
with the same unmodified offline reader, arguments and whole-unit
observer. All 28 earlier ordinary and observed [control receipts](../T24/attack/readers.tsv)
were checked before the 14 new passes. Each new pass used fresh private
storage and one [K04 model](models.tsv) above the read-only reference.
Input hashes matched before and after each run. The access trace
confirmed one model read and the expected field, save and script access.
All 42 readers recorded the same [5,334 registrations](../T02/registry.tsv) in order.
Each new pass recorded seven warnings besides mismatches and no script
fault. All reached the forced stop with no crash or natural match end.

[Complete file hashes](attack-files.tsv) include the extra rows after
360. Shared changes compare each reader with the same-mode reference
over their common tail. The counts apply individually to states, views
and ordered entries. K04 retained 11 changed updates at 361–371 in
westorder only. Four K04 observer pairs had different view and entry
tail lengths. Only clear, centerorder and westorder matched all five
files within the pair, including registration.

Live hashes use T24 line order with LF after each row. File and order
hashes use native bytes. Health and creation group hashes cover the
T24 columns after trial and provider, joined by spaces with LF per row.
Interval hashes cover beat, reference, control 4 and K04 in that order.
All use SHA-256. The [portable tests](attack.test.mjs) check these
measurements against T24. This local model substitution leaves an open
simulation discrepancy. It establishes neither full standalone agreement
nor lobby interoperability.
