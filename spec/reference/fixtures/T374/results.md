# T374 · Water deaths and sensor upgrades

The [five fixed families](../../../../tools/differential/README.md#t374--reproduce-51-pairs)
use the T305 Actor Lab controls and native match seed 9821. The
[water windows](windows.tsv) use generation seed 3840. Keep each
script, recording and screened manifest together by job. The baseline
is installed sim-92, manifest
`b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2`.

## Live comparison

[Combined](combined.tsv) collects **five separate diagnostic layers**
over [sim-92](sim-92.tsv). Use the T370 initial arm and the full arms
for T362, T371, T372 and T373 from [interventions](interventions.tsv).
The aggregate does not establish that a single installed provider passes.

| Measure | sim-92 | Five successful arms |
| --- | ---: | ---: |
| Live matches | 64/102 | 102/102 |
| Ordinary live matches | 32/51 | 51/51 |
| Ordered marker matches | 58/102 | 102/102 |
| Both live and marker matches | 56/102 | 102/102 |
| Unequal states of 52,842 | 7,774 | 0 |
| Unequal views of 52,842 | 7,774 | 0 |
| Unequal entries of 439,414 | 37,928 | 0 |
| Unequal checks of 1,152 | 192 | 0 |
| Missing reports | 0 | 0 |
| Unequal ordered markers of 541,352 | 361,944 | 0 |
| Strict matches including tails | 2/102 | 2/102 |

Each of the 19 failed ordinary cases also failed with observation.
The baseline had eight live passes with unequal markers and two
ordinary failures with equal markers. Both armies remained unresolved
at the test caps. Keep post-cap differences separate from live results.
Neither complete match outcomes nor lobby exchange were tested here.

## Earliest live difference

On unmodified sim-92 both URS0303 runs first differ at completed state
14, lane `e`, entity `50000001`. The probe's first unequal numeric read
is slot 31 X at script tick 17. The ordinary reference reports removal
at tick 206 and sim-92 at 380. The [T371 sampled-chain arm](../T371/redirect.md)
makes all 26 marker streams match but leaves two live failures. Their
first unequal entry at 14 is now `e 5ff00000`.

The [single-action crossing](redirect.tsv) holds nine observed slots
fixed and varies turret 1 and muzzle 20. With neither, turret alone or
muzzle alone, both trials first differ at that neutral update. Each
arm has 382 unequal states, 382 unequal entries and eight unequal
checks across the pair. Both slots together match, as does the complete
action. The neutral entity's measured lifetime and the weapon's
attachment rule support attribution to the redirection sphere. Its
identity is inferred. No direct sphere XYZ or rotation was sampled.

## Controls and limits

* In T373 the root intervention leaves six live failures. The observed
  and full interventions both match all 52 runs. This covers the
  selected death variants only. Among all 45 water probes, 13 enter
  StartSinking, 32 enter SeabedWatcher and 45 enter SinkDestructionEffects.
  DRL0204 and UAL0106 have no observed CreateWreckage callback before
  the cap. All three riders were aboard at carrier loss.
* T362 and T372 already match live on sim-92. Five probes first differ
  on a numeric point at script tick 5. The action interventions remove
  clock differences but leave 55,710 and 103,653 unequal point rows
  respectively. The full interventions clear both. In T372 the idle
  sonar and radar turn off at 63 and return at 147 and 167 respectively.
  Both retry clocks are unavailable at 84. Random draws remain unobserved.
* Raising the generated UAS0305 slot 16 local Y by 0.125 changes the
  mixed and UAB3202 probe Y at script tick 13. Both ordinary runs
  survive the mutation. Four other jobs do not observe this change.
  No live difference was detected in that sensitivity check.

The [water](../../../../tests/differential-water.test.mjs),
[sensor](../../../../tests/differential-sonar.test.mjs) and
[archive](../../../../tests/differential-redirect.test.mjs) tests
check the plans, validation, input identities and per-arm counts
without access to original files. Repeating an engine comparison
requires its matching reviewer handoff.
