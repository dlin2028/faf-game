# T785 · Four land headquarters pause mid-build

[Sim-132](readers.tsv) reproduced the four interruptions in
[both recordings](arms.tsv) on the T637 Syrtis field. Across the
two runs all 302 live states and views, eight checks, 23,978 ordered
entries and 43,632 markers agreed. The 31,496 slot observations
match exactly between providers. [All four operations](production.tsv)
were previously untested in T706.

Use the [interruption protocol](../../../changes/2027-01-02-hq-interruptions.md)
and the same [reference](loads.tsv) and [installed](installed.tsv)
model and action requirements. Poll 5–148, end at 149 and compare
through cap 150. Neither army resolved. Each process reported one
startup warning. The probe preserved all 2,413 common markers on
each provider. Report placement differs at beats 50 and 100 between
the two reference arms. After the cap the [reference streams](tails.tsv)
separate at 160 for states and 161 for views and entries. For the
[installed comparison](shutdown.tsv), states still match but views
and entries first differ at 164 for ordinary and 163 for probe.
Keep these results outside strict replay passes.

## Production and release

At script tick 13 all four HQs acquired focus and the attach calls
specified −2 on the product and Attachpoint on the HQ. The attached
polls start at 14, growth at 15. Every factory held its own original
unfinished product, unchanged fraction and focus on all 15 polls
21–35. Growth resumed at 36. Focus cleared on the completion poll.
Move-off and detach calls occurred on the same tick as completion.
The first free poll followed one tick later. All eight roll-off
choices returned +90 degrees.

| HQ to product | Held fraction | Complete | Free | Queue unblock |
| --- | ---: | ---: | ---: | ---: |
| UAB0301 to UAL0106 | 0.33750000596046448 | 47 | 48 | 63 |
| URB0301 to URL0106 | 0.3857143223285675 | 45 | 46 | 61 |
| UEB0301 to UEL0106 | 0.44999998807907104 | 43 | 44 | 59 |
| XSB0301 to XSL0104 | 0.2454545646905899 | 54 | 55 | 63 |

Each completion is 15 script ticks after its T725 uninterrupted
observation. Only Cybran kept the original site. The mixed test
does not isolate a timing effect from every other input.

## Screened measurements

Join the four compressed point tables in name order one, two,
three, four. They cover 5–35, 36–72, 73–110 and 111–148.
Bodies and controls also use TSV with gzip compression. Each packed
number is one binary32 word. World body poses reorder Lua XYZW into
XYZ/WXYZ. Observed point columns contain XYZ and signed forward.
Model-based local and world rotations are reconstructions. A single
forward cannot identify twist. Keep the emitted observations primary.

* Calls, reads, exits, attachments and random record 128 callback
  markers, 87 reads or move-off requests, eight exit calculations,
  eight attachment changes and 136 intercepted draws. Product
  GetPosition calls have no caller tag. Do not attribute them all
  to clearance. Money keeps stored mass and energy, their incomes
  and their uses in that order.
* The effect table records transform samples taken before forwarded operations.
  All 43 resolved emitter points matched that tick's watch. Six were
  XSB0301 build emitters. The other 37 came from the mobile products.
  Four further XSL0104 calls used special selector −1. The four
  attach anchors used −2. Keep those special selectors separate.
  No beam call reached the hooked global. Cached dispatch and native
  paths remain unobserved. The sensitivity test uses a synthetic
  beam and supplies no gameplay evidence.
* All 576 named socket positions agreed with the numeric watch.
  The link table contains all 137 attached polls. Preserve factory socket
  XYZ and normalize the socket quaternion in binary32. The resulting
  pose agrees exactly with the product body, including signs.
* The local table supplies V2 rest values, parent paths and scales. Start
  headquarters at the command pose on tick 5. Use measured world
  body pose after that. Scale local translations once. Compose
  ordered controller deltas onto scaled rest then through each
  parent using V2 join. The point model reproduces all 23,472 factory
  watches and all 2,102 product watches through completion.
* All four socket yaws change from zero to binary32 pi/2 at 14.
  XSB0301 slots 6, 1 and 2 continued through the pause at +5, +8
  and −3 degrees per second. From tick 6 accumulate radians with
  f(previous + f(speed × f(0.0017453292))) where f rounds to binary32.
  Use a positive Y rotation, with the signed value above.
* URB0301 group 218 loaded once per recording. All 71 track identities
  were checked against V2. From tick 6 use the 101-key duration of
  1.5 seconds. Phase is f(f(100 / 1.5) × measured seconds). Use the
  V2 interpolator, join its result to inverse unscaled rest and
  scale that delta's translation once. The control table preserves all 3,432
  contributions of the 24 moving slots at 18 sampled phases. Rate
  fell to zero at 21, holding 0.70000004768371582 seconds through
  35. Rate +1 at 36 advanced to 0.80000007152557373. The clock
  wrapped then held 0.20000024139881134 from 45.
* XSL0104's slider remained active while construction was paused.
  Start at 0.5. For ticks 15–54 use progress c from t−2, except
  tick 16 uses poll 15, ticks 21–36 use poll 18, tick 37 uses
  poll 36. The fitted operation is local Y translation by
  f(max(f((1−c) × 0.5), previous − f(f(c³) × f(0.1)))).
  The fitted lift changed from 3eff6bef at 21 to 3efc47eb at 35.
  This is a fit to signed point observations. There is no direct
  slider offset getter.
* After release all four walk clips loaded. The probe did not
  expose a walk clock. The final 5,922 product points retain
  world observations and a rest-only local baseline. Of these,
  5,781 differ from that baseline. Both providers agree at these points.
  Do not infer exact walking rotations from those modeled columns.

## Repeat

Select the T637 field with `FAF_GAME_SYRTIS_FIELD`.
Use separate empty working directories for the ordinary and
probe runs and the installed comparison.

```powershell
node tools/differential/main.mjs plan --family hq785 --out out/hq785
node --test tests/differential-hq*.test.mjs
```
