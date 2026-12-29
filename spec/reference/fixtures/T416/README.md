# T416 engineer service

## Installed sim-96 results

All 148 ordinary and observation jobs matched live behavior through
beat 400. All 74 pairs were neutral. The comparison covered 59,348
states, 1,332 scheduled checks, 59,348 views and 959,638 ordered
entries. The reader emitted 1,331 native reports. Only UEL0208's
ordinary interruption trial lacked the packet at beat 400. The
computed check matched. After the cap, 1,159 view rows and 14,609
entry rows differ. State and check tails match.

Ordered script markers matched in 145 jobs. The three remaining
probes account for all 14,464 unequal point readings out of 482,256.
XEL0209 first differs at tick 5 on slot 6 X. UEL0309 first differs
at tick 6 on slot 4 forward X in both timing trials. The two
diagnostics below use separate candidate layers and do not change this
installed result.

All 49 land registrations completed repair, reclaim and capture
in at least one trial per operation. This includes the four
capture stalls that recovered with two power stations. Each
powered capture restarted at 56. Three Air construction pods still
lack independent command evidence. The three regular Aeon engineers
have root readings only. Their emission paths remain open.

| Coverage among 147 land actor and operation pairs | Count |
|---|---:|
| Focused work with the required outcome | 147 |
| Productive work before and after a service stop | 139 |
| Also zero shared progress throughout the stop | 130 |

Eight turret operations lack a service stop and restart. Only
XRB0104 capture met the interruption criteria among the nine
turret operations. URL0301_cloak, URL0301_stealth and XSL0301_missile
stopped all service work but retained shared progress readings.
These nine operations have no strict interruption credit.

## Reproduction

See [the scenario and scoring requirements](../../../changes/2026-12-29-engineer-service.md).
Each family generates ordinary and observation arms in that order.
From the project root, run

```powershell
node tools/differential/main.mjs plan --family engineerPilot --out <new-directory>
```

| Batch | Family | Jobs | Input varied |
|---|---|---:|---|
| A | engineerPilot | 8 | First four regular engineers |
| B | engineerRest | 40 | Remaining completion and interruption pairs |
| C | engineerVariantsPilot | 10 | Commander, support commanders, XEL0209, XRB0304 |
| D | engineerTiming | 2 | XSL0309 later clear |
| E | engineerCommanders | 16 | Other commanders and two later clears |
| F | engineerPresetsA | 24 | First twelve remaining presets |
| G | engineerPresetsB | 24 | Last twelve presets |
| H | engineerTurrets | 4 | XRB0104 and XRB0204 with shared sites |
| I | engineerIsolated | 6 | Three separated turret pairs |
| J | engineerPower | 8 | Added power for the four stalled presets |
| K | engineerEarly | 6 | Clear at 18 for three fast captures |

The installed sim-96 digest is
`dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198`.
The UEL0309 group 168 diagnostic layer
`d71b46900a1cee14f081b9bf85790caf73a36bc0a80de23445b4521d14317da6`
uses the original 40 batch B manifests. It recovers all 10,918
unequal readings and matches all 96,924 point samples. The XEL0209 layer
`2ab2bc731a1327f13faf458438ebc225fd8b79c19f75c4d0a0ba038bfe8310d1`
uses the same ten batch C manifests. It recovers all 3,546 original
arm differences, matching all 39,006 point samples while preserving
ordinary and probe states. The installed baseline stays separate.

After reference screening and installed runs, regenerate the tables
from a work directory with the original batch names. A uses
`phase416/screened` and `qualification27/differential/service416-96`.
Append the lowercase batch letter to `416` in both paths for B–K.
B also uses `service416b-open` and C uses `service416c-arm`. The optional last argument selects
batch letters for a partial report.

```powershell
node spec/reference/fixtures/T416/record.mjs ../.work <new-directory>
node --test tests/differential-service-roster.test.mjs tests/differential-supply-service.test.mjs
```

## Reading the tables

- `pins.tsv` records screened identities and native writer and reader
  checks. `sim-96.tsv` separates live comparisons through 400, missing
  reports, ordered markers, signed points and differences after the cap.
  `differences.tsv` gives the first unequal marker per stage and slot.
  `open.tsv` and `arm.tsv` report the separate batch B and C diagnostics.
- `actors.tsv` counts distinct credited operations per registration.
  `work.tsv` separates focus, productive work, health change at clear,
  reissue and outcome. `rates` gives tick/rate pairs when observed.
  `automatic.tsv` groups focus intervals by actor and actual work
  target. Shared health changes cannot isolate one actor's contribution.
  `power.tsv` tracks army energy readings under the recorded condition.
  `paired-power.tsv` compares the four F and J capture pairs at the
  transition ticks, with signed energy bits and the original target.
  `stoppedAndResumed` requires stable health, no focus or action in
  the gap and productive work on both sides of the clear. The stricter
  `interrupted` also requires zero shared progress throughout that gap.
- `poses.tsv` lists local scaled rest XYZ and WXYZ per slot. `body`
  indexes seven signed world channels in XYZ and WXYZ order. `point`
  indexes six signed world channels in XYZ and forward order.
  `restMatches` counts exact coincidences with the rest projection.
  Equality alone cannot establish which controllers contributed.
- In `channels.tsv`, each comma-separated run begins with an inclusive
  script tick, a slash and one or more adjacent binary32 hex words.
  Each eight-digit word covers one successive tick. Hold the last
  value through the tick before the next run, or through 398 at end.
  `xel0209.tsv` presents the same four points in 84 inclusive intervals
  for direct checks of the arm intervention. The four `uel0309-168-*`
  tables are the screened control inputs and fitted timing evidence
  supplied independently by the specification reviewer. They are
  inputs to the opening correction and stay separate from the
  report generator's output.
