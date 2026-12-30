# T449 · Flight, first stride and a shared animation regression

Compare the installed sim-98 and sim-99 readers using the
[paired runner](../../../../tools/differential/README.md). The plan
extends [T442](../T442/README.md) with all 34 pairs from
[T444](../T444/README.md). Match each [recording](recordings.tsv)
by ID, native recording and script digest. Require the same pins
and commands in both editions and neutral ordinary/probe pairs.
See the [measured totals](comparison.tsv) and [first changes](first.tsv).

| Comparison | Sim-98 | Sim-99 |
| --- | ---: | ---: |
| Live | 1,270 | 1,270 |
| Ordered observations | 1,242 | 1,268 |
| Strict through reader tails | 20 | 19 |

Both editions matched 580,050 live states and views, 12,782
computed checks and 7,408,908 ordered entries. All 28 failing
flight probes recovered, including 2,697 ordered observations.
Both XEA0306 shield probes first lost agreement at tick 30 on
entity 1048580, slot 6, X component. Their 2,920 unequal rows
occurred while the live state continued to match. See
[changed verdicts](changes.tsv) and [tail changes](tails.tsv).
Six stored reports are absent. Sim-99 has 8,647 differing
post-limit view rows and 65,296 differing entry rows. State
and check tails matched.

## Gameplay evidence

The [alternate-roster runs](stock.tsv) retain the installations
and inputs from [S24](../T439/sim-98.tsv) and [S34](../T436/sim-98.tsv).
S24 recovered all 19,420 states, 389 checks and six timed results.
It reproduced the full reference state, checks, result stream
and counters from the [activation trial](../T447/S24-15022-interventions-all.tsv).
The S34 reader instead lost agreement at 26,421. Count 2,593
unequal and 678 absent states, 52 unequal and 13 absent checks.
The first unequal check was 26,450. No timed result matched.

The [69 distinct transport recordings](unique-ordinary.tsv)
matched through 460. [Detailed counts](verified-totals.json)
separate the three groups and their overlap. An initial
`arrival/uel0303` run missed the terminal marker. The complete
rerun had the same live rows. Of 4,385 position and direction
observations, 252 differed, all from the mixed-load group.
All 72 sampled births matched.

The [coverage totals](sim-99.json) exercise 401 of 675 IDs.
The [per-ID operations](operations.tsv) keep blocked and
unobserved combinations separate. Operation marks describe
their own measured predicates. A matching shield state can
coexist with a differing attachment observation.
