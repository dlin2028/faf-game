# T479 · Water factory release and interruption

Use the [T376 ordinary and probe procedure](INDUSTRY.md) with the
[T305 pinned inputs](README.md), seed 9821 and beach field. In
[T466](../../spec/reference/fixtures/T466/operations.tsv), eleven
stationary water factories have no measured operation. Exercise all
eleven, with five previously exercised headquarters as controls.

```powershell
node tools/differential/main.mjs plan --family industryYards --out C:/lab/yard-cases
node --test tests/differential-industry.test.mjs tests/differential-yards.test.mjs
```

From [T306](../../spec/reference/fixtures/T306/method.md) select base
Water structures with FACTORY and NAVAL, positive BuildRate, TECH2 or
TECH3. For each faction in alphabetical order require exactly one
source per row below. Spawn in table order in army 1 at script tick 5,
Y 12 and Z 192. Use the T376 identity rotation, grants and hold fire.

| X | Source | Product | Interruption |
| --- | --- | --- | --- |
| 52 | TECH2 RESEARCH | TECH1 engineer | Clear and retry except Seraphim, which resumes |
| 100 | TECH3 RESEARCH | TECH1 surface ship | Resume |
| 148 | TECH2 SUPPORTFACTORY | TECH2 engineer | Resume |
| 196 | TECH3 SUPPORTFACTORY | TECH3 engineer | Resume |

Choose the shortest T05 edge to a same-faction base mobile with Water
occupancy and the required tier and category. Ships require NAVAL and
RULEUMT_Water. Sort by 10 × BuildTime / BuildRate in ticks then ID.
Require four distinct products and known numeric slot counts. Use the
T376 cap formula, giving 350 ticks. The T376 minimum estimate does not
apply. TECH2 yards can start a TECH1 engineer in the 18 ticks before
pause even though the estimate is only 29 ticks. Test that premise.

Order one unit per source at 12. Pause all at 30. At 45 resume or
clear, stop and unpause per table. At 76 reissue only cleared builds.
Preserve X order at each stage. For feedback reductions keep the source
at its original X and retain both active HQ controls for a support site.
Keep all retained orders, remapping site numbers in spawn order.

Use T376 census, probe, parser and scoring. Require linked partial work,
growth and a surviving factory with a complete detached product at the
last census. Score interruption separately on 15 held samples followed
by same-entity progress, or disappearance, empty focus and a distinct
growing retry. A blocked request or missing release earns no completion.
Reject wrong spawn, order or missing samples. Test altered pause, parent,
retry and slot fields. Compare live states, entries, views, checks, tails
and probe neutrality separately. This measures support with both HQs
present. It cannot prove which HQ is necessary.

Keep script ticks separate from completed beats. Record body XYZ in map
units and signed WXYZ from Lua XYZW. Numeric slot XYZ and forward are
world samples only. For failed releases request the [screened parent
chain](../../spec/GOAL.md#simulation-critical-attachment-transforms) at
the actual build and release reads with signed local XYZ, WXYZ, scale,
controller order, fractional phases, holds and transitions. Leave any
unmeasured components open.
