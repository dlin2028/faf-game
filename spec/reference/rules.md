# Residual simulation data and construction

The compatible stack reuses the engine and external FAF 3840 rules. It needs new providers for the installation dependencies in [the access record](dependencies.md). The observer asked the engine for specific gameplay quantities after registration, recorded the [model selection calls](model-queries.md), and compared the results with and without original archives. No original blueprint script is part of this specification.

## One prop definition

The T01, T02 and T03 traces all resolved a single installation-supplied prop blueprint at `/props/defaultwreckage/defaultwreckage_prop.bp`. It must contribute exactly one prop to the global registry. The independent file runs in the standard prop registration environment. Use the normal `PropBlueprint` entry point, with the ID resolved from the filename. Retain the existing module `/lua/wreckage.lua` and the class binding `Wreckage`. Provide neither a second copy of that module nor a duplicate category registration.

| Observable field | Required result after native initialization |
| --- | --- |
| Membership tokens in order | `RECLAIMABLE`, `OBSTRUCTSBUILDING` |
| Collision | Axis-aligned local box, enum value 1, full extents 0.3 × 0.1 × 0.5 along X, Y and Z. Center offsets all zero. |
| Physical defaults | Average density 0.49. Diagonal inertia approximately 0.021666666, 0.028333334 and 0.008333334. Use the engine's single-precision derivation from the dimensions. |
| Primary and secondary footprint | Both 1 × 1, occupancy bits 0, flags 0, slope and both water depths 0 |
| Defense | Initial and maximum health both 50 |
| Economy | Maximum reclaim mass 1, maximum reclaim energy 0 |
| Display link | Mesh identifier `/props/defaultwreckage/defaultwreckage_mesh`, uniform scale 1 |
| Selection | Three extents of 1, center offsets all zero, Y offset 0.5, desired shooter cap 3 |
| Life bar | `LifeBarRender` is boolean false, offset 0, size 1, height 0.1 |

Field names and the native nested records are in [the field index](catalog/blueprint-fields.tsv). In `src/moho/entity/REntityBlueprint.cpp`, unspecified X and Z footprint sizes round up from object extents. When the product of inertia components is zero, for each axis the engine adds the squares of the other two extents and multiplies by the binary32 value of 1/12. Preserve that order. `RPropBlueprint::OnInitBlueprint` then completes the display path against the source and normalizes it. Preserve a reference even when no mesh with that key was observed in the registry. Do not add a new mesh definition just to satisfy a name. A unit-specific wreck can supply its own runtime model and resource values.

Test with the other controlled inputs held fixed. The registered prop must have ordinal 4940, and the original 5,334-entry sequence must be unshifted. Omitting it must exhibit the T01 negative control. Compare the native initial checksum, then destroy a unit, compare the wreck's effective reclaim quantities, start reclaim, interrupt, resume and check removal. A matching initialization alone cannot establish those later behaviors.

## Which units are selectable?

For measured results in a running army use the [construction trials](construction.md), [instance observations](fixtures/T06/actors.tsv) and [positive choices](fixtures/T06/edges.tsv). The initial commander in each of these four trials accepted nine choices. The static categories below are broader.

Use [the candidate graph](fixtures/T05/category-candidates.tsv) to plan coverage. A row means a creator's compiled category predicate contains the target's ordinal. It does not imply a player may issue that build at tick zero.

The assessor resolved only the loaded rules through the native `GetUnitBlueprints` and `GetBlueprintFromOrdinal` interfaces. For each registered creator, evaluate its compiled build-category membership against each registered unit. Start with the four commander identifiers. Repeatedly add every candidate of an already included creator until nothing changes. Retain the edges of those creators. Repeat the computation with all SCD archives unmounted and the same map supplied to the observer. The generated graph and derived scale limits were byte-identical in those two configurations. The full-reference observer also matched the 190 baseline states and four T01 checksums. This test concerns the external FAF interface. It does not validate a full game without the archives.

| Root | Direct category matches | Reachable including root before restrictions |
| --- | ---: | ---: |
| `uel0001` | 51 | 109 |
| `ual0001` | 51 | 107 |
| `url0001` | 52 | 118 |
| `xsl0001` | 47 | 95 |

The union has 429 keys, 152 of which have outgoing edges. The retained table has 2,938 edges. Treat this as an upper bound for that specific traversal. It omits other paths such as creation by script, a starting civilian army, a transported payload and a special ability. A category outside this set can still supply a dependency. Never delete the other registered IDs based on this traversal. Registration itself affects the match.

For a live subject and target blueprint, `Unit::CanBuild` in `src/moho/unit/core/UnitBuildQueries.inl` uses the target's ordinal in three sets. Require inclusion in the current army filter and the subject's compiled build categories, and exclusion from the subject's current restriction set. Evaluate on the actual subject, including upgrades or a change of owner. Evaluate placement, resources, unit cap, queue and subject availability separately. For example, eligibility for a ship does not make a dry tile a valid construction site.

The native `CanStartBuilding` predicate rejects a missing army or economy. For finite values it accepts immediately when both stored amounts exceed 0.001. Otherwise, for each resource require nonpositive cost or income of at least 0.001. Both budgets must qualify. Preserve the strict storage comparison and inclusive income comparison. Test storage exactly at the threshold with income a little below, at and above the threshold. This predicate alone does not predict when an unfinished job spends its next increment.

## Sizing an independently drawn model

[scale.tsv](fixtures/T05/scale.tsv) supplies bounds for each of those 429 keys. The mesh reference is the registered link. Select the actual model using the [mesh resolution rules](models.md). Multiple keys can share one model. Never overwrite a model already supplied by the winning external provider.

The three size columns are the native full collision extents divided by the positive display uniform scale, rounded once in binary32. A nonpositive scale uses divisor one for this planning table. The integer is the native movement enum. Use the numbers as a local coordinate envelope for original geometry. No visual mesh, attachment position, hit probability or animation can be reconstructed uniquely from those bounds. Author new surfaces and shapes and apply the engine's normal instance scale once.

For a model with observed lookups, create independently named internal parts and bind the required case-sensitive public selector names to slots in the [observed index range](model-limits.tsv). Preserve negative and sentinel cases. Use every explicitly observed duration in [the timing table](animation-timing.tsv) for its clip. A duration alone cannot settle its spatial motion. Verify muzzle emission, ground contact, loading, unloading, transport, projectile impact and damage before reporting a successful stock comparison.
