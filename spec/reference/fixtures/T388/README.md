# Production, shields and contact on sim-94

Run the [paired tests](../../../../tools/differential/README.md)
against the [installed manifest](../../../reproduction/sim-94.md).
Replay the T376, T377, T378, T379, T380, T382 and T384 windows.
Use the original scripts and recordings. The provider order is
identical across the two installed runs except for generated content.
The [read ledger](reads.tsv) binds the 42 action groups to observed
file opens. The [implementation contract](../../../changes/2026-12-29-production-shields.md)
defines the transforms and contributing slots.

| Recorded set | Live on 93 | Ordered on 93 | Live and ordered on 94 | Different live states on 93 | Different live states on 94 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Factories and upgrades T376–377 | 28/34 | 21/34 | 34/34 | 7,990 | 0 |
| Reduced production T378–380 and T382 | 6/16 | 8/16 | 16/16 | 8,002 | 0 |
| Shield receivers T384 | 28/36 | 22/36 | 36/36 | 174 | 0 |

[Installed comparisons](installed.tsv) pair by source and job.
`script`, `recording` and `manifest` respectively identify the
generated scenario, the native recording and the screened reference
manifest. The first live state and the first differing script marker
use different clocks. Every measured state, view, ordered entry and
script event counts within its job. The reduced runs repeat parts of
the same workload. They do not represent 86 unique mechanics.

The first production mismatch at state 5 coincided with a differing
UEB0304 root observation. In [isolation runs](interventions.tsv)
`short385-pilotModels` recovered both live comparisons but left one
probe unequal. Including the action inputs recovered both. For the
stationary shield test, the first divergent projectile was entity
10000004 at state 64. Restoring the aim inputs alone recovered the
four live comparisons but left two unequal probes. The complete
static intervention passed all four in both measures. The shield
suite had zero unequal native checks even before repair. See
[T385](../T385/requirement.md), [T386](../T386/requirement.md)
and the independent [S53 effect sequence](../T365/compare-plume2.tsv).

The 31 diagnostic arms are separately identified by layer digest.
The installed runs have no diagnostic layer. Across 72,086 live
states and views, 1,487,342 entries and 1,360,812 events, sim-94
removed 16,166 state differences, 28,510 entry differences and
152,032 event differences. All 1,526 computed checks agree.
The powered air probe recording lacks the packet at 400, so only
1,525 could be checked against stored reports. The 320 earlier
native disagreements cleared. A [fresh air pair](air-repeat.tsv)
includes all nine reports per job. Keep the first recording.
Only three of 86 trials also matched the shutdown tails.

[Through this window](sim-94.json) the cumulative run has 404 trials
in 202 observer pairs. It includes the 216 [earlier comparisons](../T357/sim-94.json)
and 102 [water comparisons](../T374/sim-94.tsv). Two additional
missing reports in the earlier windows, ride at 350 and shield at
300, were observed in [unchanged repeat jobs](../T391/repeat.tsv).
These fresh recordings do not alter the first-run denominator.
The roster counts use the operations defined by this suite. They
leave unobserved variants, conditional effects and later tests open.
