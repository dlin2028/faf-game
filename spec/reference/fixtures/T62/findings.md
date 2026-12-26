# Resource rates changed without an adjacency warning

Seven of eight touching pairs changed a measured rate at beat 44. Both creation orders showed the same values. All separated controls matched their respective single-occupant rates. The comparison uses one army, completed structures and an explicit removal. The tests never reproduced the nil-index warnings from [the long matches](../T61/findings.md).

| Site | Measured occupant and rate per second | Separated | Touching |
| ---: | --- | ---: | ---: |
| 1 | UEB4202 energy demand near UEB1201 | 200 | 175 |
| 2 | UEB4202 energy demand near UEB1301 | 200 | 162.5 |
| 3 | UEB0101 energy used while working | 20 | 17.5 |
| 4 | UEB1201 energy produced | 500 | 541.6669921875 |
| 5 | UEB1301 energy produced | 2,500 | 2,656.25 |
| 6 | UEB1103 mass produced | 2 | 2.25 |
| 7 | Energy produced by each UEB1201 | 500 | 500 |
| 8 | UEB1103 energy used | 2 | 1.875 |

At 5, 15 and 30 the factory had zero consumption in every configuration. At 44 it used 4 mass in both configurations. When the second actor was removed at 45, the first sample still showed every affected surviving rate at its previous value. The samples at 55 and 75 agreed with the respective single-occupant control. These samples only bound the recovery interval.

The [nine runs](trials.tsv) include the [rejected timing pilot](timing.md), corrected survey, empty field, both one-sided cases and four [paired placements](pairs.md). The diagnostic event order was the same on the server and reader. The [measurements](readings.tsv) record 544 observations of live actors and 96 absences after explicit removal. The [actor table](actors.tsv) records 100 created structures across the runs. The one-site tests are conditional on reproducing a failure. There was no callback error to isolate here.

All 774 live states and 18 scheduled checks agreed with the reader's computations and both recorded reports per case were present. The 900 reader states and 24 computed checks include rows beyond the configured stops. No game reached victory. The reader registered 5,334 entries in each case. See [trace identities](checks.tsv), [access totals](access.tsv), [warning categories](warnings.tsv) and [receipt rules](reporting.md). The earlier completed games still require separate investigation, including [placement during construction](../T64/README.md).
