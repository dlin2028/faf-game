# T540 · Rider motion after carrier loss

Use the [trial rules](../../../changes/2026-12-31-rider-gaps.md) with
the sim-112 installation. Generate both arms of each family with
the [case generator](../../../../tools/differential/cases.mjs).
Names start with `cargo` and end with the uppercase ID and scout count.
The [roster](roster.tsv) screens 113 riders including 25 presets.
Static codes `l` and `p` identify the first local and parent differences.
Following slots after `>` inherit that cause. Action groups distinguish
different (`d`), omitted (`o`) and unobserved (`u`) bindings. A clear row
only describes the paths checked here.

## What ran

Every [ordinary script and probe](paired.tsv) agreed on their common
[streams through 500](through-cap.tsv). Each [native recording](native.tsv)
provided eleven distinct reports. Preserve the shared startup diagnostic,
the [activation failure](fault-portable.tsv) below and the separate
[shutdown differences](tails.tsv). The two extra controls came from a
scout counter that continued after the third XRL0305 selection.

| Rider | Scouts | Selected groups | First changed probe tick on sim-112 | Unequal markers |
| --- | --- | --- | --- | ---: |
| XSL0305 | 0 | 433 | 266 | 220 |
| XRL0305 | 0, 1, 2 | 339, 337, 338 | 265 in each | 335, 475, 399 |
| XSL0101 | 2, 3 | 407 and 409, 406 and 409 | 265, none | 387, 0 |
| XRL0305 extra | 3, 4 | 338, 337 | 265 in each | 456, 380 |
| XRL0302 diagnostic | 0 | 336 on approach, 335 on board | 5 | 3,621 |

The first four rows cover sixteen [trials](trials.tsv) per provider.
Both providers matched 8,016 states and views, 176 scheduled checks
and 73,138 ordered entries. The [first differences](first.tsv) were in
sampled transforms. Replacing the active death controls recovered
2,650 controls and two point observations across 35,626 markers.
No helper draw or live outcome changed. See the [event hashes](event-hashes.tsv),
[measured visits](visits.tsv), [loaded inputs](reads.tsv) and [layers](files.tsv).
The earlier 408 selection remains covered by T422.

## Reproducing the motion

Join the [numeric routes](plan.json), [bindings](bindings.tsv),
[clock parameters](actions.tsv), [local inputs](inputs.tsv) and
[signed sample words](values.tsv) as specified for [sim-113](../../../changes/2026-12-31-extra-rider-controls.md).
Expand singleton components to the frame count. Use little-endian
binary32 words in frame order for each sequence digest. Preserve all
unselected tracks, parent order, scale and sign.

Use the [V2 evaluator](../../../v2/evaluate.mjs). Round the ratio of
last frame index to duration before multiplying by elapsed seconds.
For each active fold then death controller, join the interpolated local
with inverse rest, scale its translation once and join this delta with
the preceding scaled local. For XSL0305 slot 1, XRL0305 slot 18 and
XSL0101 slot 4, compose fitted pitch `3f800000 b80dc000 00000000 00000000`
before the post-action quaternion. Keep local XYZ. Compose parents from
the body out. The [stages](stages.tsv) include actual timer reads and
selected scheduled controls. From tick 265 or the first XRL0302 hold
at 256, the [seven planned probes](summary.tsv) fit 5,837 periodic and
46 consumer samples. The two extra controls fit 836 periodic samples.
World slot WXYZ is reconstructed and checked against measured XYZ and
forward. The observer measured the body quaternion directly.

## XRL0302 diagnostic

The ordinary runner rejects this pair. Both reference arms have an extra
discarded-object activation failure in writer and reader. Use the
`rider-fault` command with the same arguments as `run` for these two
pinned recordings only. It checks the source manifests, script fault
counts, [portable trace](fault-portable.tsv) and [surrounding markers](fault-markers.tsv).
The first [trace digest](faults.tsv) retained an inner installation prefix.
The portable procedure normalizes both prefixes through `units.nx2/`
in the four trimmed lines, uses forward slashes and hashes LF-separated
UTF-8 with no trailing newline. Every [candidate](fault-candidate.tsv)
reproduced the interval between control 255 and rider 256 in the probe.
The exact substage is unknown. No ordinary batch receipt is issued.

Rest alone left 3,481 differing markers, fold alone left 1,532 and
both together left 108. The fold correction recovered the two timer
reads at 268 and 275. The [hold](hold.tsv) resets time from 2 to 0 and
rate from +1 to −1 at tick 256. The [hold fit](hold-fit.tsv) cannot
distinguish identical frame-zero contributions from rest on slots 2–9
when the remaining controls are retained.

The remaining 108 errors are slots 1–9 on every tick from 16 to 27.
At marker 138, tick 16, slot 1, X was `42e00095` on the reference
and `42dff7bb` with just the rest and fold corrections. Fit one
[walk phase](walk-phases.tsv) per tick against all positions and
forward vectors. Tick 16 snaps to key 6 across frame words
`40bff7cf` through `40c00831`. Ticks 15 and 28 use rest. Replaying
the same phases with each set of walk tracks reproduces all
[154 observations](walk-stages.tsv) per side. These phases are inferred.
Only the local control sequences enter the provider. The complete layer
matched 5,536 markers on both arms combined. The fault remains, and
these two runs contribute no clean coverage.

Run `node --test tests/differential-extra-riders.test.mjs tests/sim-113-controls.test.mjs`
to verify generation, receipts, transform fits and fault isolation.
