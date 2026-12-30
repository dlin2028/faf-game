# T443 · Last scheduled reports in fresh recordings

The [T425 inventory](../reference/fixtures/T425/reports.tsv)
retains six missing stored reports, including two subsequently
observed in a fresh docking recording. Keep all of those file
identities and results. Make one additional paired recording of
each remaining affected scenario using its existing test recipe.
Take the first recording of each role, keeping failures.

| Scenario prefix | Earlier gap | Beat |
| --- | --- | ---: |
| ride-late | probe | 350 |
| shield-on | ordinary | 300 |
| barrier-air-on | probe | 400 |
| service-416-uel0208-resume | ordinary | 400 |

Use the same engine, packages, script bytes, seed, scenario,
settings and cutoff as the corresponding T425 jobs. Run the
original-data writer and reader privately. Record both native
file hashes and compare stored check labels and values against
the writer, reference reader and installed candidate. Keep
separate counts for computed checks and reports actually on
disk. Compare the full live streams through the inclusive
cutoff and account for trailing rows separately.

Reject changed scripts, beat substitution and duplicate rows.
Record any missing report in either role, whether or not the
corresponding earlier recording had one. A fresh file can show
a previously unobserved report. It cannot repair the first
recording. Keep these jobs out of the primary edition totals.
