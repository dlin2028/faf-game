# T429 · Beam and projectile launch paths

Recreate the [two pairs](../../../changes/2026-12-29-aim-consumers.md).
Use [the screened events](aim429-scope.md) for the signed inputs,
[the replay identities](aim429-pins.tsv) for each arm and
[the results](sim-97.tsv) for the paired comparisons.
The changes in [the two model layers](layers.tsv) were tested
separately. Both retain the same sim-97 installation.

| Unit | First live difference | Different live states | Changed checks | Restored live runs |
| --- | ---: | ---: | ---: | ---: |
| XSL0402 | 5 | 192 | 4 | 2/2 |
| UXL0021 | 18 | 266 | 6 | 2/2 |

The installed ordinary XSL0402 run has matching marker order despite
the difference on live states. The corrected controls recover all
four live comparisons and all four ordered streams. All four have
differences after the live boundary.

The [beam measurements](aim429-beams.tsv) distinguish slot position
and forward direction from the beam entity's own orientation.
The [projectile births](aim429-births.tsv) distinguish release from
subsequent [damage](aim429-damage.tsv). Seven releases include six
hits attributed to the unit before the cap. One other hit has a
different source and amount.

The [URL0401 selector map](url0401-selectors.tsv) records
declarations separately from the twenty earlier observed launches.
Unobserved uses stay open.
