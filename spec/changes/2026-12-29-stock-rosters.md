# T436 · Altered AI rosters on seven stock fields

Follow the [T431 procedure](2026-12-29-stock-followup.md) and
[T387 reference checks](../reference/fixtures/T387/method.md).
Use the [T289 stock scenarios and start order](../reference/fixtures/T289/cases.tsv)
at full player capacity. Keep the same pinned scfa-re runtime,
FAF 3840 packages, registry, profiles isolated per run, native
writer, unfocused reader, speed 10 and one command source.
Assign each row in order to the first free low-priority lane,
with at most two concurrent lanes. Use 46,000 server beats,
watchdog 10,800 seconds. Keep the first recording and first
original-input replay, including failures. Score a limit without
a terminal outcome only as a prefix.

The seed is 436000 plus the numeric case suffix. Read each vector
in T289 seat order. Faction values 1, 2, 3 and 4 select UEF, Aeon,
Cybran and Seraphim respectively. Equal team numbers are allies.
Apply the last column to both multipliers. Preserve every other
T289 setting and keep the truce and cap values as strings.

| Case | Cells | Seed | Unit cap | Truce minutes | Factions | Teams | AI | Victory | Cheat and build multipliers |
| --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | ---: |
| S23 | 512 | 436023 | 375 | Off | 2,4 | 3,2 | adaptivecheat,techcheat | demoralization | 1.5 |
| S36 | 256 | 436036 | 375 | Off | 3,2,4,1 | 4,2,5,3 | techcheat,adaptivecheat,rush,turtlecheat | demoralization | 1.5 |
| S34 | 512 | 436034 | 500 | 2 | 4,1,3,2 | 3,2,3,2 | adaptive,techcheat,adaptivecheat,turtle | decapitation | 1.5 |
| S20 | 1024 | 436020 | 375 | 4 | 2,4,1,3,4,2 | 2,4,3,2,4,3 | techcheat,rush,adaptive,turtle,adaptivecheat,techcheat | demoralization | 1.5 |
| S06 | 1024 | 436006 | 375 | 2 | 4,2,3,1 | 3,2,2,3 | turtlecheat,adaptivecheat,medium,techcheat | demoralization | 1.5 |
| S01 | 1024 | 436001 | 500 | Off | 3,4,1,2,4,1,2,3 | 3,2,3,2,2,3,2,3 | adaptivecheat,techcheat,medium,turtlecheat,adaptive,rush,tech,techcheat | decapitation | 1.5 |
| S21 | 2048 | 436021 | 375 | 2 | 4,2,3,1,2,4,1,3 | 2,3,4,2,3,4,2,3 | techcheat,adaptivecheat,rush,tech,turtle,techcheat,medium,adaptive | demoralization | 1.5 |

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
