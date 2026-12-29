# T408 · Water death selection coverage

[The specification](../../../changes/2026-12-29-sinking-coverage.md)
sets the order of the nine windows. Each uses a new set of verified
pairs to choose the next trials. The first used the T388 and eight
T395 reports. Preserve those reports and the actual job files. In
this example `reports` holds their absolute directory names followed
by completed T408 batch directories, in run order.

```powershell
$feedback = foreach ($report in $reports) { '--feedback' ; $report }
node tools/differential/water-variants.mjs --seed 395 --batches 13 --scouts 8 @feedback --out $next
```

Windows one to eight ran 13, 12, 5, 3, 3, 1, 1 and 1 pairs.
After count eight, only group 438 on XSS0103 remained open. Repeat
with `--scouts 16` and the same accumulated feedback. The ninth
window required one pair with nine scouts. Rescoring left no
unpaired water actions. The 40 pairs opened 27 distinct water
actions on 13 actors, including the [19 outstanding](water-choice.tsv).
The combined screen covers 83 of 83 water action paths on 42 actors.
The 12 other actions on those actors are outside this water screen.
A paired path counts a read and makes no claim about other operations.

## Comparing two installations

Use the same sealed reference work directory for both runs. Run the
following for each batch from the project root. It checks the recording,
job definition, observer arm, engine identity and reference manifest
before comparing completed states, ordered observations and shutdown
tails. Use an ordinary install for each run. It rejects diagnostic layers.

```powershell
node tools/differential/recheck.mjs $work $priorBatch $currentBatch
```

[Each installed comparison](installed.tsv) includes the trial inputs
and hashes for the sealed job. The manifest column identifies the
reference job. The candidate package pins are
`0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5`
for sim-95 and
`dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198`
for the tested sim-96 build. These results cover only these batches.

All 80 jobs on each package matched 36,080 live states, 800 checks
and 253,660 ordered state entries. Ten jobs on sim-95 had unequal
observations, including 41 point readings. The new run matched all
20,953 event rows and 6,640 point readings with neutral observers.
Only one job matched the full shutdown tail, down from two. The probe
`water395-395-4-uas0102-p` lost tail equality. Keep this regression
separate from the successful live comparison.
