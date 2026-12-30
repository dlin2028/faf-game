# T439 · Altered AI rosters on six stock fields

Follow the [T431 procedure](2026-12-29-stock-followup.md) and
[T387 reference checks](../reference/fixtures/T387/method.md).
Use the [T289 stock scenarios and start order](../reference/fixtures/T289/cases.tsv)
at full player capacity with the same teams. Keep the same pinned scfa-re runtime,
FAF 3840 packages, registry, profiles isolated per run, native
writer, unfocused reader, speed 10 and one command source.
Assign each row in order to the first free low-priority lane,
with at most two concurrent lanes. Use 46,000 server beats,
watchdog 10,800 seconds. Keep the first recording and first
original-input replay, including failures. Score a limit without
a terminal outcome only as a prefix.

The seed is 439000 plus the numeric case suffix. Read each vector
in T289 seat order. Faction values 1, 2, 3 and 4 select UEF, Aeon,
Cybran and Seraphim respectively. Equal team numbers are allies.
Apply the last column to both multipliers. Preserve every other
T289 setting and keep the truce and cap values as strings.

| Case | Cells | Seed | Unit cap | Truce minutes | Factions | Teams | AI | Victory | Cheat and build multipliers |
| --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | ---: |
| S15 | 512 | 439015 | 375 | Off | 2,4,3,1 | 2,3,2,3 | adaptivecheat,techcheat,turtle,adaptive | demoralization | 1.5 |
| S26 | 512 | 439026 | 500 | 2 | 3,2,1,4 | 2,3,2,3 | techcheat,turtlecheat,rush,adaptive | decapitation | 1.5 |
| S35 | 512 | 439035 | 375 | Off | 4,1,3,2 | 2,3,2,3 | turtlecheat,adaptivecheat,tech,techcheat | demoralization | 1.5 |
| S17 | 512 | 439017 | 375 | 2 | 1,3,4,2 | 2,3,2,3 | adaptive,tech,rushcheat,techcheat | demoralization | 1.5 |
| S24 | 1024 | 439024 | 375 | 4 | 3,4,1,2,4,3 | 2,3,2,3,2,3 | techcheat,adaptivecheat,medium,turtle,adaptive,techcheat | demoralization | 1.5 |
| S14 | 1024 | 439014 | 375 | Off | 4,2,3,1,1,4,2,3 | 2,3,2,3,2,3,2,3 | adaptivecheat,techcheat,turtlecheat,adaptive,rush,techcheat,medium,tech | demoralization | 1.5 |

Check the seed, ordered players, start positions, teams, settings,
field companions and actual providers. A changed input invalidates
its comparison. Preserve the recording and command digests through
playback. Compare initialization, every live state and scheduled
check, report delivery, ordered army outcomes and terminal beat
against each reader. Identify civilians, missing or extra reports,
warnings and faults separately. Record the first unequal operation
and any unobserved suffix. Keep scored runs free of added simulation
code or diagnostic hooks. Share only screened measurements and
receipts. Keep raw data and private recordings outside the project.
