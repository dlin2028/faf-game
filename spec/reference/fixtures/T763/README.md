# T763 · Land repair and reclaim on the generated Yard field

[The full service run](service.tsv) completed five operations marked
untested in [T706](../T706/operations.tsv) and repeated two UAL0105
controls. Each issued order had to affect its own target. At the
shorter cutoff URL0107 was still repairing, with 583.19781494140625
of 600 HP restored. The longer run reached 600 on script tick 274.

| Actor | Repair reached full HP | Reclaim removed rock |
| --- | ---: | ---: |
| UAL0105 control | 139 | 30 |
| UAL0303 | 138 | 30 |
| URL0107 | 274 | No order |
| XRL0403 | 28 | 16 |

See [all seven lanes per recording](lanes.tsv). Repairs had queue
type 20 and the intended focus. Reclaims had type 19 and target
but no focus. Reclaim effects acquired the [target body positions](endpoints.tsv.gz)
on tick 14. These tests cover the two-army diagnostic settings only.

## Comparison

The [four original recordings](arms.tsv) and [sim-132 readings](readers.tsv)
agreed on 1,124 live states, 1,124 ordered views, 71,040 entries and
24 scheduled checks. Both arms stored all computed live checks.
No native mismatch or army result occurred. Both controlled
cutoffs leave both armies unresolved. Both observed runs retained
the ordinary gameplay sequence on each provider, with 3,533 common
markers at 240 and 4,733 at 320. Each probe observed 110 random draws.
The early aliases and engine-internal draws remain unmeasured.

All 14,428 unit XYZ and forward samples matched, including the moving
URL0107 chain. Each probe differed on 61 rock direction samples.
The first was root 0 of 804259994 on tick 5 at (74.5, 36.9765625,
223.5). Forward X was 0 on the reference and −0.80551350116729736
on the candidate. This repeats the [T740 observation](../T740/README.md).
The [actual reclaim queries](queries.tsv) used the prop body without
a slot. No order, economic or live state effect was observed.

No run matched every post-cutoff stream. [Reference vs candidate](shutdown.tsv)
first differed in the presence of views and entries at 258, 335 or 337.
Keep those comparisons separate from [ordinary vs observed reference
tails](tails.tsv). The failed first long probe queried a negative slot
and added two faults. It is excluded. The revised probe forwards the
three calls with selector −1 and leaves their source positions unknown.

## Paths in use

Of 41 [observed effect calls](effects.tsv) at cap 320, all 38 measurable
sources agreed with their same-tick XYZ watches. UAL0303 used slot
15 on 0/15 for repair. URL0107 used slots 12 and 13 under 0/5/10.
XRL0403 used twelve URA0001O helpers at 0/1. The owner's slot 42
was watched only. Four UEB1101 exhaust calls used 0/1/7 at tick 62.
The reclaimers used numeric root 0. These are requests measured
immediately before forwarding a call. The engine's internal beam
transform is unobserved. [Actual loads](loads.tsv) include the
XRL0404 and URA0001O models from the declared FAF units package.
The remaining seven listed files used generated content.

[Body poses](bodies.tsv.gz), [points](points.tsv.gz), [local controls](locals.tsv)
and [clocks](clocks.tsv.gz) use binary32 hex words, XYZ with Y up
and WXYZ after Lua XYZW conversion. The point observations contain
world XYZ and forward. The local and world fit columns are predictions.
The [baseline fit counts](fits.tsv) measure that prediction separately
from candidate equality. [Callbacks](callbacks.tsv) keep event order.

The [URL0107 turn](turn.tsv.gz) is a fitted model. Evaluate V2 group
249 on 0, 5, 10, 12 and 13 relative to inverse rest. Scale translation
and compose onto scaled rest. Use phases 0, 2, …, 16 on ticks 14–22
and rest otherwise. From tick 6 apply X half-angle `b80dc000` in
radians on slot 10 after animation. Retain child locals. All 1,570
XYZ and forward observations fit, including both muzzle calls. Values
through `b80dc004` also fit. Clock, exact angle and roll remain inferred.

## Repeat

Use the [service specification](../../../changes/2027-01-02-yard-service.md).
Set `FAF_GAME_YARD_FIELD` to the verified [T731 field](../T731/yard-inputs.tsv).
Generate each pair, then compare with the existing differential runner
on the pinned readers, preserving its ordered inputs. The terrain and
save come from Fourteen. The controlled two-army scenario does not test
ordinary lobby delivery.

```powershell
node tools/differential/main.mjs plan --family service763Pilot --out out/service763Pilot
node tools/differential/main.mjs plan --family service763 --out out/service763
node --test tests/differential-yard-service*.test.mjs
```
