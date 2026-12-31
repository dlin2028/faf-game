# T489 · Production through mobile factories

The [T483 census](../reference/fixtures/T483/operations.tsv) has seven
unexercised external factory variants. Use the registered actor, helper
and build relations from [T306](../reference/fixtures/T306/capabilities.tsv)
and its [options](../reference/fixtures/T306/build-options.tsv).
Validate each extra option against the base actor's measured options.
Create only the complete mobile parent. The engine and active rules
supply the helper, attachment and product.

## Actors and orders

Use one site per T305 field, seed 9821 and an ordinary and observed
arm for each schedule. At tick 5 put army 1's parent at X 100. Use
the flat field at Z 104 for land and air and the beach at Z 192 for
the five ships. Supply energy and mass as in T484. Keep both commanders
and the parent on hold fire. Observe the actual layer and ownership.

| Parent | Start | Stationary product | Moving product |
| --- | --- | --- | --- |
| UAA0310 | Air | UAA0101 | UAA0204 |
| UAS0303 | Water | UAA0101 | UAA0204 |
| UAS0401 | Water | UAL0105 | UAL0309 |
| UEL0401 | Land | UEL0101 | UEL0203 |
| UES0401 | Water | UEA0101 | UEA0204 |
| URS0303 | Water | URA0101 | URA0204 |
| XSS0303 | Water | XSA0101 | XSA0204 |

The specification review identified a parent-owned attachment carrying
ZXA0003, with the same army's external factory attached below it.
The helper has the parent's ID plus `ef`. Require its back-reference
to identify the same parent. Submit one factory build to the parent's
external factory at tick 12. In the second schedule order the parent
east to X 164 at tick 9. Pause the helper at 30 and resume at 45.
Keep the default deployment policy. Follow stationary cases through
beat 250 and moving cases through 400.

Resolve the following selectors on the parent for each observation.
The factory and product columns give the name and zero-based slot.
Follow the recorded parents through slot zero.

| Actor | Factory | Product |
| --- | --- | --- |
| UAA0310 | Attachpoint02 14 | Attachpoint01 15 |
| UAS0303 | ExternalFactoryPoint 14 | Attachpoint02 11 |
| UAS0401 | ExternalFactoryPoint 26 | Attachpoint01 15 |
| UEL0401 | ExternalFactoryPoint 65 | Build_Attachpoint 76 |
| UES0401 | ExternalFactoryPoint 43 | Attachpoint08 32 |
| URS0303 | ExternalFactoryPoint 19 | Launchpoint 14 |
| XSS0303 | ExternalFactoryPoint 16 | Attachpoint02 8 |

Five air producers can store products. Look for a 21-tick wait after
the surfaced UAS0401 releases its engineer. UEL0401 can still be
preparing when the pause arrives. Follow the transition into work,
the slider, release and closing separately from completion.

## Measure

Keep per-tick unit identity, focus, completion, parent, pause, cargo
membership and product lifecycle in both arms. Separate command
acceptance, actual work, completion, storage and release. A product
in the owner's cargo is a storage result. A surviving complete child
outside the cargo with no other parent is a release. A skipped order,
unavailable helper or unfinished product cannot credit production.
For interruption require the same partially built product before,
during and after the pause, constant work while held and growth after
resumption. Credit movement only with a measured change in position.

In the observed arm record progress on both entities, body XYZ and
signed WXYZ and numeric slot XYZ and forward through the parent chain,
including the transition into and out of the hold and the completed
product. Compare named sockets with their numeric lookups when resolved.
Use the V2 attachment procedure for signed local stages and rotations
on any unequal path. A forward reading alone leaves twist unresolved.
Keep proof of creation distinct from a structural declaration.

Compare both arms and providers through the cap, retaining ordered
markers and entries, live states, computed checks, stored reports
and tails separately. Identify the first unequal slot, input, actor
and stage. Reuse a single stationary site for isolation before extending
a correction to other sites. Keep historical factory scripts unchanged.
