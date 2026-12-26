# Constructing a field

Use a square in X and Z with side N cells and N+1 vertices per axis, origin in the upper left. Height Y increases upward. The side, extrema, water, no-rush radius, counts, player order and case labels come from [the catalog](catalog.tsv). The original stock layouts are outside these inputs. This is a specification for new playable worlds. The following construction fixes the simulation constraints while allowing different artistic detail.

## Starting geometry

Rotate coordinates about the center by the listed degrees, taking positive angles from +X toward +Z. Round home and route points to integer vertices. Resource centers always have fractional part 0.5 in both axes. List players in team order.

* **Banks** uses two parallel lines at ±0.29 N along local X. Place equal numbers on each. Assign alternate seats to opposite banks. Space seats on each line by 0.68 N divided by the number on that line. Center each line along Z.
* **Wheel** distributes homes at equal angles on a circle of radius 0.31 N starting on −X. Alternate between the first and second halves of the circle so the first two lobby seats are as far apart as possible. A two-seat wheel has opposite homes.
* **Fan** uses the same order with a slightly asymmetric radius at each station, between 0.28 N and 0.35 N. Stagger the angular positions by at most 0.08 radians. The front road curves between the stations.

From each starting point lead a broad dry path to its front about 55 to 65 percent of the way out from the center. Connect neighboring fronts with two-segment bends around the middle. Use two distinct interior routes on a two-player field. A banked field has cross-links and a route down each bank. Add alternative routes on the outer reaches where needed. Keep the middle of a lagoon open for the lake. Provide at least one linked route between every pair of bases. No route needs to follow a stock path.

## Buildable surfaces

Use the same ground elevation for all dry construction pads and paths. On wet maps place them within the measured interval above the surface. Otherwise use the lower half of the height interval. Round heights to a whole multiple of 1/128 before use. Leave at least a ten-cell clear radius on a starting pad. Each resource has at least three flat cells in each direction, clear of other sites and edges. Set the Y field on markers to the actual build plane. Publish ordinary `Mass` and `Hydrocarbon` markers, with resource enabled and the size and amount in [the profile](README.md).

1. Put the home mass sites on the four diagonals about nine cells from each axis at the home. Put a home hydrocarbon site on a flank when the count permits one per seat.
2. Divide remaining sites into equal per-player groups and a remainder. Use clusters at the front, along the home road and on an outer approach. Distribute individual sites on successive rings around the cluster. Reject collisions with previous sites and homes. Forbid two centers within five cells of each other in both coordinates. A fixed angular step near 137.5 degrees and a deterministic seed avoid lining up all of the outlying sites.
3. Reserve unmatched sites for the shared approaches. The faction assigned to a seat must have no effect on generation. Keep a dry path at least six cells wide to each cluster and flatten the complete footprint of each resource building. If a valid candidate cannot be found, fail the build with its profile ID.
4. Mark a rally and defensive area for each home and an expansion area near each front. Represent the linked waypoints in three graphs, `DefaultLand`, `DefaultAir` and `DefaultAmphibious`. Include intermediate points on long connections. Use symmetric adjacency without self-links or dangling marker names. On wet maps add naval areas and a `DefaultWater2` graph for connected, sufficiently deep points. Keep separate pools separate. Do not invent naval sites on shallow or dry fields.

## Relief

Create a new seeded height function. Use normalized local coordinates centered on the map, with half-width 1. Rotate the evaluation frame to put the long terrain features parallel to the formations. Blend a low-frequency displaced surface with shorter detail, then grade toward the protected paths and pads. The field generator may sample the large-scale functions at a coarser resolution and interpolate. Retain the full N+1 grid for the game. The types specify the dominant shapes.

| Style | Dominant features |
| --- | --- |
| inlets | Several narrow radial bays with intervening ridges. Vary their depth and separation. |
| sound | Winding strip of low ground between coastal banks. Break up the coast with a second frequency. |
| channel | Deep, relatively narrow meandering channel along the length of the map, with a side arm. |
| delta | Diverging channels cut through low ground. Modulate their widths along the flow. |
| swell | Disconnected high patches and low saddles amid open water. |
| lagoon | Depressed center, irregular elevated rim and shallow coastal shelves. |
| quarry | Repeated round depressions of varying radius on a broken high plain. |
| fault | A long displaced step and steep escarpment intersected by valleys. |
| terrace | Broad steps at multiple heights with sloped edges. |
| fold | Curved parallel ridges. Cross the ridges at different angles. |
| mesa | Isolated flat upper shelves over low, undulating ground. |
| basin | A broad central hollow with a lifted, broken outer rim. |

Blend each pad edge and each path edge with a cubic smooth step. Do not paint an impassable bluff across a protected route. Ensure the lowest and highest vertices outside the protected area reach the measured limits and no vertex exceeds either one. A wet field requires some genuinely submerged ground. The marker graphs and previews must be computed from the final terrain. The ordinary engine owns movement, resource extraction, AI, damage and line of sight.

## Identifiers and reproducibility

Use the catalog seed only during generation. The match seed remains a separate lobby option. Names have lower-case ASCII stems. Retain every ID, title, team order and seed under the specified map version. After delivery, a changed layout needs a new version. Keep prior recordings tied to their original files. Test two fresh builds for byte identity. A comparison key never participates in scenario lookup.
