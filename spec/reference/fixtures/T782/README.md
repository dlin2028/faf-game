# T782 · Three pairs of sim-132 AI writers

The methods in [the exchange protocol](../../../changes/2027-01-02-syrtis-writers.md)
used fresh games on both [T744 installations](../T744/README.md).
Both installations wrote a recording and read both files on each
field. All six games finished on their own. All twelve reads matched
the corresponding earlier reference through shutdown. No player
orders were issued.

| Field and receipt | Seats | Live states | Stored reports | First unequal byte | Reports placed at different advances | Winning armies |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Plateau](default.json) | 2 | 6,256 | 126 | 4,647 | 87 | 1 |
| [Six](sixseed.json) | 6 | 13,340 | 267 | 5,800 | 193 | 1, 3, 5 |
| [Eight](eight.json) | 8 | 16,900 | 338 | 6,440 | 226 | 1, 3, 5, 7 |

## Native differences

The writers agreed at every live beat. Across the three pairs, 36,496
states and 731 scheduled checks matched. The first difference in report
placement occurred at beat 150 in each pair. All 506 moved reports
preserved the reporting source, beat, digest and order. Both Plateau
files recorded 6,268 advances. Both Six files recorded 13,340 and
both Eight files recorded 16,900. Keep the native bytes intact.

Each of the four reads per case used the actual source recording and
target installation. The twelve comparisons cover 145,984 live states,
24 shutdown states, 2,924 stored reports and 64 timed army results.
The extra computation at 16,900 in each Eight read brings the computed
total to 2,928. The tests distinguish a placement difference from a
wrong digest or wrong issuer.

The ordered synchronization stream, lane counts and registry matched
the [Plateau](../T531/default.json), [Six](../T541/sixseed.json) and
[Eight](../T548/eight.json) reference reads. The shared diagnostics
remain in each receipt. Six recorded two AI faults and two failed
location lookups per process. Eight recorded one AI fault, one other
fault and three failed lookups. The installed readers accessed 54,
165 and 228 models respectively. Local paths and raw logs remain private.

## Repeat

Pass the two verified roots, each with all seven generated maps.
Use one fresh directory per case and then review the closed outputs.

```powershell
foreach ($case in 'default','sixseed','eight') {
    $output = Join-Path $Results $case
    node tools/syrtis-exchange.mjs $Player $Relocated $output $case
    if ($LASTEXITCODE) { throw "exchange failed for $case" }
    node tools/syrtis-exchange.mjs $Player $Relocated $output $case --review
    if ($LASTEXITCODE) { throw "review failed for $case" }
}
node --test tests/syrtis-three-exchange.test.mjs
```

All six writers and twelve readers ran locally on one host. These
tests cannot establish isolation from the original installation,
public lobby admission or automatic map delivery.
