# T41 A09 emitter and trail results

The [A09 observer](a09-observed.tsv) recorded three errors. The
[reported IDs and callers](a09-requests.tsv) agreed with the
[loaded models](a09-reads.tsv). Each overlay run read the UEB2304
model once and the XAA0202 model three times from the sim-16 layer.

| Unit | Caller | Requested selector | A09 errors | Isolated reference result |
| --- | --- | --- | ---: | --- |
| UEB2304 | CreateAttachedEmitter | `Turret_Muzzle_Right01` | 1 | [A09 slot 9](a09-model-queries.tsv) |
| XAA0202 | CreateTrail | `Contrail_Right` | 2 | [A06 slot 15](a06-model-queries.tsv) |

The trail request matched the [A06 call](a06-requests.tsv) on model,
unit, API, argument, rule and selector. A06 observed one failure. A09
observed two. Both use the same five-file overlay. We reused the
[A06 final2 test](a06-controls.tsv) for that pair.

The [original game](../T35/a09.md) failed once on
`Turret_Muzzle_Left01` and three times on `Contrail_Left`. The overlay
observer recorded [two hits each](a09-prior.tsv) at slots 6 and 14
respectively. The trace does not identify individual calls across runs
or assign beats to them.

## Historical playback

The [retained profile](a09-inputs.tsv) mounted five sim-16 files from
the T35 A02, A06, A09 and A10 groups above sim-11. The original A09
server and reader agreed on all 13,536 shared states and 271 reports.
The original reader had two extra states after game end at beat 13,535.

The [three overlay readers](a09-playback.tsv) agreed on all 5,334
registry entries, 13,286 states, 266 checks, warning counts and
the terminal verdict. All ended at beat 13,283 without crashing and
returned exit code 1. Against both original streams,
[1,753 states differed](a09-intervals.tsv) from beat 11,533 onward.
Of 266 checks compared, 35 differed starting at beat 11,550. The five
reports at beats 13,300 through 13,500 fell beyond the overlay run.
The overlay ended 250 states short of the server stream and 252 short
of the original reader. The data cannot establish what caused the drift.

## Isolated emitter test

The [final1 controls](a09-controls.tsv) issued one validity query per
observer on UEB2304. The overlay missed the name and the reference
resolved it. The negative control kept the complete five-file overlay.
The logged results, identified model reads and native lookups agreed.

The ordinary and observed readers matched on each provider through beat
60. The [first differences](a09-runs.tsv) between providers occurred at
state 5 and check 50. Neither provider reached game end in this short
test. Each overlay run reported one checksum mismatch. Neither reference
run reported one. Retest actual calls on a provider with the bindings.

Run `node validate-a09.mjs` in the T41 directory with the A06 tables.
