# T451 · Air attacks on naval targets

Use [the air and naval sequence](../../../changes/2026-12-30-air-navy.md)
and the [T450 procedure](../T450/README.md). Generate a fresh plan.

```powershell
node tools/differential/main.mjs plan --family strikeSea --out "$work/sea"
node --test tests/differential-strike.test.mjs
```

All six aircraft reached their [selected mounts](trial.tsv).
The [sim-99](sim-99.tsv) and [sim-100](sim-100.tsv) installations each
matched all 12 runs through state 400, including 4,812 states and
views, 108 checks, 66,626 entries and 6,274 ordered observations.
Each run retains reader-tail differences. All ordinary and probe
pairs agreed on their common observations.

The [90 observed launches](release.tsv) all used the intended target.
UAA0310 fired ten times through each of indices 6 and 7 without an
explicit attack order. Join by probe and weapon before counting them.
Forty-four shots have one confirmed rack and selector but two legal
muzzle ordinals. Preserve `1,2`. The observations establish eight
[outlet paths](outlets.tsv) across seven weapons. They do not
resolve the ordinal choice within a duplicate or certify impact.

The tables pin the same reference and script identities as T450.
For each selector compare the ordered [path samples](muzzle-paths.tsv),
[target observations](target.tsv) and launch. XYZ is in map units,
orientation is WXYZ and all components retain binary32 precision.
