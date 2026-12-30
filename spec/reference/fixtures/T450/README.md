# T450 · Airborne bomb release

Follow [the firing specification](../../../changes/2026-12-30-bomb-release.md)
and the [paired runner](../../../../tools/differential/README.md).
Use fresh directories for each plan. The reference reviewer records
each plan on the pinned laboratory and screens the measurements.
Give the candidate runner the same plan and sealed recording identities.

```powershell
node tools/differential/main.mjs plan --family strikePilot --out "$work/pilot"
node tools/differential/main.mjs plan --family strikeRest --out "$work/rest"
node --test tests/differential-strike.test.mjs
```

[Four initial aircraft](pilot/trial.tsv) and [seven follow-ups](rest/trial.tsv)
exercise the eleven base air bomb mounts. The [first installation](sim-99.tsv)
and [second installation](sim-100.tsv) each matched 22 live runs
through state 400, 8,822 states and views, 198 checks, 117,966 entries
and 8,744 ordered observations. The ordinary and instrumented cases
agreed on their common observations. All reader tails had differences.
See the four trailing columns for each scope.

All 111 recorded births match the observed position, orientation
and initial velocity. Sixty DEA0202 births differ in direction from
the muzzle. Trace the call stack to establish the intended target for
66 releases, nine UEA0103 and 57 DEA0202. At 283 the second XSA0402
release targeted the commander. Count 110 launches at the intended
target and one elsewhere. A matching birth does not establish a hit.

Each subfolder includes sources, native checks, limits, selector
bindings and per-release measurements. Event ordinals start at zero.
Match on case ID and serial, keeping the enclosing call separate.
Positions use map units and rotations use WXYZ binary32 words.
Each installation row pins the replay, generated script, reference
manifest and reader. Private recordings remain with the reviewer.
