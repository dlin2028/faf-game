# T468 · Moving targets during XEL0305 death

Use the [screened measurements](../reference/fixtures/T468/pair/README.md)
and [input identities](../reference/fixtures/T468/pair/pins.tsv) with
the T305 flat field, seed 9821 and sim-102. Reproduce the three pairs
in order with the `deathTarget` family. Each ordinary script and probe
has its own recording. Keep the provider inputs fixed across each pair.
All times below are script ticks unless marked as completed states.

## Cases

Set the commanders and spawned units to hold fire. Spawn at tick 5
with identity rotation. End the script one tick before the stated
cap. Record the following in issue order.

* **drop468** loads a class 3 XEL0305 at (112,16,112) into URA0104 at
  (112,25,108) on tick 10. Move to (112,12,204) at 100 and kill the
  carrier at 250. Observe through beat 500. Retain the seat callbacks,
  cargo and attachment tests, layer, loss and disappearance. The probe
  samples body and slots 0, 1, 4, 7 and 13 each tick before commands.
  Record global helper draws and any passenger position reads, offsets,
  projectile and wreck callbacks after the kill. Distinguish the reported
  Water layer while attached from the later Seabed impact. Require an
  actual read before crediting a sinking timer. Global draws alone do
  not identify their owner.
* **aim468** places DRA0202 at (112,34,42), enemy XEL0305 at (116,16,96)
  and a friendly UEL0105 at (104,16,90). Enable the aircraft and issue
  its attack at 8. Kill the target at 30 and observe through beat 100.
  Probe weapon 2. Sample the target and live projectiles from tick 23.
* **guide468** substitutes XSA0203 at (112,26,42), kills at 53 and probes
  weapons 1 and 2 with samples from tick 45. Keep both empty calls at 53.
  A launch increments the ordinal only when it returns a live projectile.

## Ordered observations

Keep numeric entity keys, selector spelling, argument order and ticks.
Record body and projectile world XYZ WXYZ, velocity in simulation units,
target XYZ, and world XYZ and forward for each sampled joint. Move Lua's
fourth orientation component to the front. Preserve signs and binary32
precision. Key each flight by its successful launch ordinal and entity.
Resolve its target only on a unique same-tick XYZ match with a sampled
target slot, 1 (Torso) or 4 (Turret). Retain the parent chain, clock,
fractional phase, first unequal field and tick for that read. A projectile
getter supplies no target rotation and does not prove a steering update.
Compare motion separately from the target returned. Keep isolated control
samples distinct from consumer reads.

Compare every state, view, ordered entry, scheduled check and shared
marker through the cap. Count an operation only for a neutral pair
on both providers with positive reads of the required model and action.
Retain all probe markers and compare timed and untimed order. A missing
event or read cannot demonstrate a match. Reject changed commands,
recording identities or input hashes. Keep the later tails separate.

## Diagnostic action change

Verify [bindings](../reference/fixtures/T468/pair/bindings.tsv), scale
`3d810625`, names, indices, parent and signed unscaled and scaled rest
words. Use [inputs](../reference/fixtures/T468/pair/inputs.tsv) and
[values](../reference/fixtures/T468/pair/values.tsv) to supply eight
local controls. Expand each XYZ WXYZ column from a singleton or its
full frame count. Reject nonfinite or malformed words, changed digests
over interleaved little-endian binary32 values, duplicate controls, wrong
lengths or changed bindings. Preserve group 307's exact root, replace
the roots of 308 and 309 and append 1 then 4 to each. Keep frame counts
61, 71 and 61, durations `40000000`, `40155555` and `40000000`.
Leave other channels, model, action timing and fold 310 unchanged.

Use the [V2 evaluator](../v2/evaluate.mjs) with binary32 operations.
Apply the held fold at zero for the drop before the death action.
Multiply seconds by the rounded ratio of frame intervals to duration.
Interpolate with the V2 endpoint rule, compose with inverse unscaled
rest, scale only the translation of that delta and join it to incoming
local. Carry unbound locals unchanged. Resolve 0, 1, 4 in parent order
from the body. Banks at completed frame n cover script ticks n and n+1.

The sim-102 controls expose 39 and nine unequal post-lethal target
readings beginning at 31 and 54, respectively. Test for these even if
all native states agree. Compare the 105 drop and 84 air control
differences separately, retaining residual differences on 7 and 13.
The three pairs exercise 307 and 309. Group 308 has an older recorded
load, so leave its dynamic intervention coverage open here.

## Reproduction and limits

From the project root, use a new directory for the plan and each run.
Set `$work` to the reviewer's opaque T305 batch, `$layer` to the
diagnostic directory and `$pin` to the sim-102 manifest digest.
The adjacent layer index is an array of path, byte length and SHA-256
triples in group order. Serialize as compact JSON with a final LF. The
[intervention table](../reference/fixtures/T468/intervention.tsv)
records the expected digests. The test recreates the three action
records and bytes independently of the installation.

```powershell
node --test tests/differential-death-target.test.mjs
$tool = 'tools/differential/main.mjs'
node $tool plan --family deathTarget --out $cases
$args468 = @('--cases',$cases,'--work',$work,'--kit','out/sim-102','--pin',$pin,'--bin','.tools-build/src')
node $tool run @args468 --out $baseline
$index = (Get-FileHash -LiteralPath "$layer.json").Hash.ToLowerInvariant()
node $tool run @args468 --layer $layer --digest $index --out $targets
```

Both [comparisons](../reference/fixtures/T468/comparison.tsv) match
the 1,406 live states, 34 scheduled checks and 12,858 entries. The
[consumer observations](../reference/fixtures/T468/effects.tsv) show
all 48 getter differences corrected without a change in projectile
motion. The [remaining 42 samples](../reference/fixtures/T468/residual.tsv)
come from the drop probe on slots 7 and 13 at ticks 265–285.
No sinking timer read or effect on steering or damage was demonstrated.
The [later views and entries](../reference/fixtures/T468/tails.tsv)
still differ in all six cases. These capped runs establish neither a
game outcome nor a strict replay match.
