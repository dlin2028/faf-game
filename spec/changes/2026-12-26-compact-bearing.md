# URL0001 compact bearing

F6 moves the generated collar closer to the centerline and places the lens almost directly behind it. Only the local X and Z displacements of the head and center turret change relative to F5. The construction origin, torso, heights, pitch trim, native controls, vertex assignments and gait stay fixed.

## Dimensions

Use the existing parent chain through body slot 0, torso slot 2, head slot 5 and turret slot 7. For each local displacement below, divide by 0.16 and round once to binary32. The existing inverse bind calculation uses those stored displacements and the accumulated parent pitch. Quaternions are scalar first. In the table, d is 2 to the power of −25.

| Slot | Parent | X | Y | Z | Rotation |
| --- | --- | ---: | ---: | ---: | --- |
| 5 | 2 | −0.00329401 | 0.48700335 | 0.08614584 | (1, 8d, 0, 0) |
| 7 | 5 | −0.0000004 | 0.09105341 | −0.05862635 | (1, −5d, 0, 0) |

The nominal horizontal offset at zero heading remains close to (−0.0032944, 0.0275195). The two offsets rotate independently. The small separation of the lateral axes matters because the engine adds and rounds each displacement at the current world position.

## Choosing a seat

The previous rear bearing gained some starts and lost exact turns. For this comparison a proposed seat must first preserve every exact observation of F5. Use the public [training](../reference/fixtures/T27/beam/training.tsv), [supplement](../reference/fixtures/T27/beam/supplement.tsv) and [angles](../reference/fixtures/T27/beam/angles.tsv) pairs. Keep each current commander pose and signed beam transform together. Exclude spawn and movement from the geometric comparison.

Start with candidate collar positions within 0.035 world units of the centerline and 0.09 forward or aft. Use the sum and difference of the lateral and forward coordinates divided by the square root of two to test small regions against the two 45-degree observations. For larger world coordinates the spacing between representable values can exceed the width of some regions.

The following approximation discards unlikely seats cheaply. For one horizontal axis, let U be the binary32 spacing at the published beam coordinate. Let e be the difference between that coordinate and the nominal rigid prediction, divided by U. Let p be the candidate collar displacement along that axis after the unit turns, also divided by U. Where both additions have spacing U, the rounding correction of the first addition lies between −0.5 and 0.5. To keep the desired final coordinate, that correction also needs to lie between e − 0.5 and e + 0.5. Check whether the interval of p crosses an allowed part of any rounding cell. Expand the intervals for the region's width and arithmetic uncertainty. Subdivide promising regions and apply smaller-spacing tests. This is a design aid. It cannot prove that rejected regions have no solution.

For each remaining candidate, use the existing native binary32 arithmetic to rotate the collar, add it to the world position and round. Check compensating lens positions near the nominal displacement. Then run the full transform calculation, including the unchanged F5 height and final normalization, on both generated meshes. The tables do not identify a unique layout. Nearby choices such as −0.00000039 for the lens lateral offset also matched in the offline experiment. No trial, heading or world position enters the generator.

## Verification

Run `node --test tests/models.test.mjs`. Compare all seven components directly for every active observation at both detail levels. Count starts and distinct poses separately because repeated idle ticks add no independent geometric evidence. Preserve the initial origin checks and the four moving samples that reject the stationary prediction. The construction evidence and the prior body and walk changes are described in [the construction origin note](2026-12-26-construction-origin.md).

On each emitted mesh, the independent calculation matches all 176 active observations, including all 27 first-active observations and all 78 distinct unit and beam pairs. F5 matched 141 active observations, with 43 differing components. The stricter test rejects F5 at `headings` beat 61. This comparison measures the public calibration set. Independent replays must test other cases.

The first offline calculation rescaled already rounded coordinates. This introduced 66 height discrepancies despite exact horizontal output. F6 retains the authored F5 height literals and rounds each offset only through the existing generator and pose evaluator.

Among the 1,695 generated resources, only two meshes differ from F5. The changed words are the X and Z fields of the local translation and inverse bind translation for slots 5 and 7. All 266 generated clips are byte-identical to F5.

| File under `units/url0001` | SHA-256 |
| --- | --- |
| `url0001_lod0.scm` | `8751372f3028cf9ad714c85abf37fdf7a9422fde7d4e48c6d3d2a9c4d04dd615` |
| `url0001_lod1.scm` | `429aa70b1b7503e2d9775de725d66734543ad8c2a68a780e373359a989223854` |
