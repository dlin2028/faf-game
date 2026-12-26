# Sim-30 attachment points and transport hooks

## Scope

Start with [sim-29](../forms/sim-29/edition.json). Use only the [20 screened selectors](2026-12-26-selector-inventory.md) and their slot numbers as new external inputs. The parents, positions, panel assignments and transport design below are our own. No measurements of original meshes, joints, mounting positions or motion enter this change. Sim-29's inventory plus the T63 A30 and T59 A29 and A28 positive rows gives the complete set of added names. Process all [reviewed groups](../inventory/README.md), including those that add no new row.

## Marker design

Replace each listed slot at level zero with a stationary marker. Multiply the following absolute coordinates by the corresponding [project envelope](../reference/fixtures/T05/scale.tsv) component and round to binary32. Use the existing identity rotation and the rounded difference from the selected parent for local translation. Co-locate additional effects on previous tips where applicable. Keep each marker free of rigid parts. Preserve the [panel sequence](2026-12-26-panel-owners.md) at every former Lug. Preserve UEA0305's existing lower barrel and mount relationship. The XEA0002 hide request addresses an empty attachment. This covers the interface only and makes no claim that a visible casing vanishes.

| Unit | Slot | Name | Parent | X | Y | Z | Panels to root |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| UAA0203 | 9 | `Turret_Muzzle03` | 4 | 0 | 0.188 | 0.152 | 0 |
| UAA0303 | 5 | `Contrail_Right` | 0 | 0.48 | 0 | -0.28 | 6 |
| UAA0304 | 1 | `Muzzle` | 0 | 0 | -0.09 | 0.46 | 6 |
| UEA0104 | 67 | `Back_Up_Muzzle02` | 31 | 0 | 0.188 | -0.048 | 0 |
| UEA0104 | 72 | `Front_Up_Muzzle02` | 39 | 0 | 0.188 | 0.482 | 0 |
| UEA0305 | 4 | `Turret_Down_02` | 0 | 0 | -0.17 | -0.065 | 4 |
| URA0104 | 5 | `Char03` | 0 | 0.234 | -0.175 | 0.149 | 0 |
| URA0104 | 6 | `Char01` | 0 | -0.234 | -0.175 | -0.149 | 0 |
| URA0302 | 3 | `Contrail_Right` | 0 | 0.48 | 0 | -0.28 | 4 |
| URL0208 | 6 | `Front_Left_Wake` | 0 | -0.31 | 0.002 | 0.32 | 0 |
| URL0309 | 3 | `Buildpoint_Right` | 0 | 0.23 | 0.59 | 0.38 | 0 |
| URL0309 | 7 | `Front_Left_Wake` | 0 | -0.31 | 0.002 | 0.32 | 0 |
| URS0201 | 37 | `AA_Barrel_R02` | 5 | 0 | 0.338 | -0.062 | 0 |
| XAA0306 | 3 | `Contrail02` | 0 | 0.48 | 0 | -0.28 | 0 |
| XEA0002 | 6 | `Shell01` | 0 | 0 | 0.16 | 0.15 | 0 |
| XRA0305 | 8 | `Exhaust02` | 0 | 0 | 0.005 | -0.41 | 0 |
| XRA0305 | 10 | `Turret_Up_Muzzle_02` | 4 | 0 | 0.188 | 0.152 | 0 |
| XSA0303 | 2 | `Contrail_Right` | 0 | 0.48 | 0 | -0.28 | 5 |
| XSB2101 | 4 | `Turret_Muzzle_02` | 3 | 0 | 0.768 | 0.482 | 0 |
| XSL0303 | 11 | `Torpedo_Muzzle` | 0 | 0 | 0.16 | 0.44 | 0 |

## Transport detail

Two positions on URA0104 were previously allocated to independent clamps. Slots 5 and 6 now serve as light sources. Move the corresponding `Attachpoint_Med_Clamp2` and `Attachpoint_Med_Clamp3` to unused slots 22 and 23, in that order. The latter slots were unmeasured panel placeholders with no owners. Keep their panel positions reserved. Maintain the clamp order for drawing, the original positions (−0.12, −0.31, 0.18) and (0.12, −0.31, 0.18) and the two original clamp blocks. Keep slots 1 through 4, 7 through 16 and 18 and 19 in place. The level-zero carrier has two large, four medium and twelve small hooks. Do not assign independent hooks to a measured name, to a measured negative query, or to the two reserved light positions.

All lower detail levels keep their existing prefix lengths and use that prefix of the new joint list. URA0104 level one includes slots 5 and 6 but excludes 22 and 23, so the two clamp blocks resolve to the root by the normal palette rule. XEA0002 level one includes slot 6. No other lower model contains one of these new names. This prefix sharing is a project rendering choice. Only level zero was measured.

## Acceptance

* Reject conflicting hits or out-of-bounds names. Verify the higher detail carrier's complete ordered hook list, clamp blocks and untouched attachment controls, and verify the prefix at both detail levels. Compare all previous design records and the emitted files. Expect exactly 16 changed level-zero meshes and two changed level-one meshes. Require the 25 displaced panel owners, two relocated clamp blocks at level zero and their root binding at level one. Keep all other designs, triangle indices, non-owner vertex attributes, animation clips and runtime files identical. Preserve the earlier editions and validate the new one from its own sealed records.
* Run the four T06 controls and verify the 20 selectors. Compare with the unobserved readers and every scheduled state and check, recording absent and extra reports separately. Test fresh games and playback across all 54 Atlas fields at capacity. Include A30, A29, A52, A07 and A28. Separate changed results between versions from a mismatch between a producer and its reader. Keep any evidence of other failed calls. No success here certifies a mixed-version match.
