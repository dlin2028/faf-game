# T384 · Shield comparison batches

Use the [measurement contract](../../spec/reference/fixtures/T384/requirements.md)
and [reviewer and candidate steps](README.md) for each family below.
Use separate work and output directories. To schedule all 32 jobs
together choose `--family barrier` instead of separate batches.

```powershell
$tool = 'tools/differential/main.mjs'
node $tool plan --family barrierPilot --out C:/lab/pilot-cases
node $tool plan --family barrierLand --out C:/lab/land-cases
node $tool plan --family barrierAir --out C:/lab/air-cases
node $tool plan --family barrierSea --out C:/lab/sea-cases
node $tool plan --family barrierCivil --out C:/lab/civil-cases
node --test tests/differential-barrier.test.mjs tests/differential-shield.test.mjs
```

For the [first eight comparisons](../../spec/reference/fixtures/T384/pilot.md),
use the same installed sim-93 provider and screened reference identities.
Check pilot health and launch coverage before further runs. After the
reviewer supplies the corresponding handoff, the normal candidate
command takes the chosen installation, tools and manifest.

```powershell
node $tool run --cases C:/lab/pilot-cases --work C:/lab/pilot-screen --kit $kit --pin $pin --bin $bin --out C:/lab/pilot-run
node tools/differential/barrier-report.mjs C:/lab/pilot-run/report.json > C:/lab/pilot-coverage.json
```

Append additional `report.json` arguments for other batches on the same
manifest and layer. Use a single combined report if the ordinary and
observed jobs were run separately. Compare missing and blocked routes
with the complete 22-ID roster.

The initial disabled sea receiver disappears at 116. Generate the
separate [survival control](../../spec/reference/fixtures/T384/requirements.md#xes0205-survival-control)
using `node $tool plan --family barrierSeaRecovery --out C:/lab/sea-recovery-cases`.
Use a new reviewer handoff. Pass its candidate report to the same
command. The optional `seaRecovery` section counts its four jobs
separately from the 32 original jobs.

* `summary.reference` and `summary.candidate` classify measured behavior
  for each receiver across both conditions. A witnessed contrast requires
  charged protection, a selected projectile with a measured damage
  route, disabled hull damage and sustained shield return. It does not
  imply equality between providers.
* `lanes` gives the first recorded activation, loss and return times in
  script ticks. Check `commonDifferences` for the common lane transcript.
  See each trial's `events.barrier.lanes` in the input report for all
  sampled callbacks and projectile identities.
* `failures` lists unequal live runs in completed-state order with the
  first changed entry and counts of unequal states, checks and entries.
  When the first changed birth coincides with that entry in the same
  probe, `projectile` gives the shooter and receiver plus XYZ, WXYZ and
  velocity XYZ, in that order, as exact decimal strings. Preserve the
  earlier point and marker differences independently.
