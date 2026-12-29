# T357 | Measured UEL0301 work

Use the **revised** pins in identity.tsv. The accepted jobs are in
phase357/revised/screened. The generated plan is the .retry set.
The original tests remain under phase357/screened as a negative control.
The revised ordinary scripts and plans were byte-identical to their
first editions. Both original recordings and receipts were reused with
their hashes verified. The two revised probes were run afresh.

## Interface

Use the Actor Lab flat field, seed 9821. At tick 5 create UEL0301 at
world XYZ (100,16,96), URB1301 at (48,16,96) and URB1302 at (48,16,72)
and (48,16,120), all on army 1. Hold ordinary and measured commands
identical. The idle pair has the same actors and no enhancement orders.

IssueScript accepts a one-element table containing the support commander
and a second table with exactly these fields. No UI selection or return
value is required. This is a normal simulation order.

| Purpose | TaskName | Enhancement | Slot | Required prior item | Mass | Energy | Work |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| Install | EnhanceTask | SensorRangeEnhancer | LCH | Empty | 600 | 20000 | 3000 |
| Remove | EnhanceTask | SensorRangeEnhancerRemove | LCH | SensorRangeEnhancer | 1 | 1 | 0.1 |

Tap OnWorkBegin, OnWorkFail and CreateEnhancement with the receiver and
case-sensitive Enhancement string. Forward all arguments and returns.
**Leave OnWorkEnd untouched.** The working state supplies a different
completion handler. Wrapping the initial method at unit scope shadowed
that handler. The first probe reached OnWorkEnd at 667 without applying
the enhancement. Removal consequently failed at 741. First changed
state, army 0 view and ordered entry (entity 1) were 667 and first
changed periodic check was 700. Omitting just that listener restored
agreement and the real installation and removal.

## Script ticks and observed behavior

Read GetWorkProgress(), HasEnhancement('SensorRangeEnhancer'),
GetIntelRadius('Vision') and GetIntelRadius('Omni') on entity 1.
The same tick's scheduled observation precedes explicit script orders.
Callbacks can run before that observation or within an order. Preserve
their line order in events.tsv. The other state flags and threshold
callbacks in the initial plan were unnecessary and were not sampled.

| Script tick | Required event or measurement |
| --- | --- |
| 5 | Zero progress, absent, Vision 26 and Omni 16 |
| 15, 16 | Issue install, then OnWorkBegin |
| 17, 18 | Usage rises, then first positive progress 0.0018666666001081467 |
| 100 | Read 0.15493345260620117, IssueClearCommands invokes OnWorkFail before the stop marker, then IssueStop |
| 101 | Zero progress, still absent, 26/16 |
| 130, 131 | Issue install again, then OnWorkBegin |
| 132 | Fresh progress 0.0018666666001081467 |
| 666 | 0.99865961074829102, absent, 26/16 |
| 667 | CreateEnhancement with the install name, zero progress, present, 45/80 |
| 740 | Issue removal after the positive sample |
| 741 | OnWorkBegin with the removal name, still present, 45/80 |
| 742 | CreateEnhancement with the removal name, zero progress, absent, 26/16 |
| 798 | Still absent, 26/16 |

Progress is strictly increasing on 18 through 100 and 132 through 666.
The removal completes between scheduled progress samples. No positive
removal progress sample is required. The idle control has zero progress,
no enhancement and 26/16 on all 114 work samples.

edges.tsv includes the observed army GetEconomyStored and GetEconomyUsage
values. Treat declared costs separately. Active installation usage was
1.1200000047683716 mass and 48.133331298828125 energy, including extractor
maintenance. Tick 742 reports 56 and 30.586666107177734, with 872.79998779296875
mass stored. Tick 743 restores 925 mass and usage 0 and 10.800000190734863.
These are the getter values without rescaling. UEL0301's model was read
from units.scd. The probe makes no pose or action-clock claim.

## Verification scope

Read the revised per-case manifests for engine, mount, tool, map and
scenario identities. The manifest trial field names the inherited lab
template. Match jobs by ID and script, recording and manifest SHA-256.
Both revised pairs agree on all shared markers, states, checks, views and
ordered entries through their caps of 800 and 120. This covers 15 shared
markers, 922 states, 20 scheduled checks, 922 views and 10902 entries.
Neutrality excludes only event, work and supply observations. A dash in
neutrality.tsv denotes no changed row through the cap. This comparison
is between original-input ordinary and measured runs. Candidate behavior
and completion beyond the requested caps are separate checks.
