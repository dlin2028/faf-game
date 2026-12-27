# Opt-in local diagnostic

## Offline checks

Use Node 24 from the project root. These tests import the generator,
reader interfaces and frozen schedules. They do not start a compiler,
server or game reader. For a private copy of this fixture, set the
test-only environment variable `T73_PROJECT` to the project root and
replace the paths below with the paths to that copy.

```text
node --test --test-concurrency=1 spec/reference/fixtures/T73/policy.test.mjs spec/reference/fixtures/T73/compare.test.mjs
```

The tests exercise the [original plan](../T52/batches.json), its
timeouts, 54 match identities and 277 slots. They check advance limits
through three full periods and malformed or displaced report examples.
One synthetic ordinary validation accepts a report delayed by one
advance. The placement check rejects the same case. Both reject a
missing report. All examples are in-memory test data. No example edits
or substitutes a recording.

## Inputs and layout

Use a trusted local Windows project and absolute local paths. Keep
the installation and build as read-only inputs. Keep the new series
and review outputs outside the project, fixture, provider and build.
Use the [T71 naming convention](../T71/README.md), with `batch1`
through `batch8` directly inside the respective series roots.

| Variable | Meaning |
| --- | --- |
| `$Project` | Project root with reviewed project tools, fixtures and original reader and sidecar under `.tools-build/src` |
| `$Provider` | Exact standalone sim-30 installation |
| `$Build` | Original private T69 build with receipt, objects list, header, two modified source copies and executable |
| `$Fixture` | T73 fixture directory or an unchanged private copy |
| `$Ordinary` | Closed T71 series root for comparison only |
| `$Gated` | Distinct new series root, containing fresh batch directories |
| `$Review` | New private comparison output directory |

[The launcher](run.mjs) has no other producer, lead, speed, period,
restore, user-supplied match or server option. Launch one numbered
batch per invocation. This example runs only the first group.

```powershell
$Group = 1
$Destination = Join-Path $Gated "batch$Group"
node "$Fixture/run.mjs" $Project $Provider $Build $Destination $Group --strict-local-reports
$BatchStatus = $LASTEXITCODE
```

Start each remaining group once in the established allocation. Preserve
the command status per batch and the original schedule. The launcher
runs one process at a time within each invocation. A worker can continue
to its next group after a completed game-level rejection. Stop affected
operations on application-control, provider or tool errors. Do not use
a missing or incomplete summary to infer a success. Keep all partial
files and the cause of interruption. If a new attempt is warranted,
choose a new directory and keep the interrupted one separately.

Each batch records `experiment.json`, `tools.json`, `timing.json`,
`plan.json` and the case directories in original label order. The server
and reader have the same evidence paths as T71. Per case, `verdict.json`
is the ordinary strict record. `outcomes.json` uses the original T51
verification. `placement.json` adds the exact closure, raw report
positions and values, matched AI roles and commander reads. A failed
placement or observer check retains its reason and fails the combined
result. `summary.json` contains all three sets plus the combined status.
A completed command exits zero only when every expected case passes.

## Read both series after close

[The comparator](compare.mjs) has no native launch path. Supply two closed
series roots for all 54 cases. Supply the individual batch directories
and the number instead of `all` to check one pair. It requires the original
paths because those paths are part of the launch receipts.

```powershell
node "$Fixture/compare.mjs" $Project $Provider $Build $Ordinary $Gated $Review all
$ComparisonStatus = $LASTEXITCODE
```

It recreates the schedule, checks closed receipts, reopens all available
recordings and runs both independent validations. It writes private
`Axx.json` rows and a hashed ledger in `summary.json`. A missing side or
invalid receipt is `incomplete`, including interrupted batch summaries.
The original stored verdicts may be displayed as unverified. They cannot
count as a success. Unchanged ordinary failures remain in the comparison.

`candidate-matched` requires verified evidence, a combined candidate
pass, an eligible control, equal common and complete live rows, equal
results and no increased fault category. The control must have verified
outcomes and either strict success, an isolated final delivery rejection
or a verified result boundary. The control's own verdict remains intact.
Changed warning counts, shutdown rows, dump and lane hashes stay visible,
even when these criteria pass. Review such differences individually.
`requires-review` records a failed comparison criterion. Exit zero means
all selected candidate comparisons met those criteria. Check the full
scope flag and the separate strict transitions before drawing conclusions.
No summary changes the status of a prior recording.
