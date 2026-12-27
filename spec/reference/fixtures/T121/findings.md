# T121. Sim-34 missed all ten names at creation

At tick 5 every [planned lookup](plan.tsv) returned false on sim-34.
The [native calls](observations.tsv) recorded ten matching misses with no
index. This establishes the sim-34 result on the four [recordings](inputs.tsv).
The reference arm and blinded comparison remain untested. No new slot,
transform or binding follows.

## What the probe changed

The [eight selector traces](queries.tsv) contain 8,436 baseline calls
and 8,446 calls with the probes. Removing the ten identified calls
from comparison copies restored the entire baseline in order. On
final3 and final1 the remaining rows also matched the corresponding
[T114 digests](../T114/statuses.tsv). Every [target and control model](models.tsv)
had a direct read from its planned provider on every applicable pass.
The UAS0304 emitter control hit slot 4 three times on each observer.
Both UEB0101 `Floatation` misses remained visible.

All four ordinary repeats matched all five historical streams. Two
probe files failed exact equality against the [series 81 controls](../T85/ordinary-readers.tsv).
Pass 4 on final2 added packet 74 and 276 entries. Pass 12 on final3
added packets 65 and 66 and 602 entries. Each extra packet and its
ordered entries repeated the terminal payload after excluding only
the beat. The [pair comparisons](within.tsv) count each longer file
against three shorter ones. The cause of the additional views is open.

## Failures and checks

All 16 [readers](readers.tsv) reproduced the historical states, computed
checks, registrations, warning order and [report comparisons](../T85/lookup-reports.tsv).
Final1 and final2 retained the mismatch at 50 and exit 1 on each pass.
Final3 had no report at 50 and exited zero despite the known computed
difference. Final4 matched. Every startup retained the [profile fault](../T113/restart.md).
No reader established a natural game end.

The [method](method.md) used the production sim-34 installation.
Two local parsers checked the observations. The [72 mutations](mutations.tsv)
altered evidence in memory. Each failed the intended check. A separate
recount reopened the 232 sealed files, checked all 16,882 native rows
and reproduced the three extra views and 878 extra entries. The private
provider seal has SHA-256
`c35862d00ff6b88861e2edb38fed9fb74920bd79b159dd715aab023f1f036095`.

In the result tables, `order` selects a pass and `probe` selects a
plan row. Script event hashes cover ordinary `LAB` lines. Non-probe
hashes cover native data rows without the header. Both use UTF-8 with
LF after each row. Native file hashes cover all bytes. Raw files stay
private. The [public checks](evidence.test.mjs) join the screened
results to the earlier faults, recordings, calls and stream identities.
