# Atlas · 54 new skirmishes

[The catalog](catalog.tsv) defines a new map for each row of [the measured scenario index](../reference/maps.json). The key in `source` is a comparison key. The playable ID is `id`. Keep both columns distinct. The client and its peers must select the same version of the same actual scenario. Substituting a different map under a stock ID would expose other players to simulation differences. Do not translate incoming stock paths to these IDs.

## What must agree

* Each square has the recorded number of cells per side, the indicated lowest and highest terrain vertices, 1/128 height resolution, the water flag and the three water levels rounded to binary32. On the two enabled but dry fields, X1MP_006 and X1MP_007, preserve the water settings without cutting below the surface. A player can use a water unit only if the normal placement and navigation tests succeed.
* Preserve the no-rush radius and the capacity and ordered names of the starting slots. Each entry of order is the suffix after `ARMY_` in the FFA team. It governs selection by lobby slot. A51 starts with ARMY_8. On all other maps slot one is ARMY_1. Each listed army must have a blank starting marker and a matching initial group. Do not add a player for an environmental or civilian army. This pack specifies ordinary competitive starting armies only.
* The two resource columns give totals, including zeroes. Every deposit has amount 100. Mass has size 1 and Hydrocarbon has size 3. Provide four nearby mass sites per home. Reserve equal sets of expansion deposits when possible. For nonmultiples of capacity put the remaining deposits in contested areas. Keep rare hydrocarbon deposits away from the starting pads when there are too few for all players.
* Use the existing skirmish map file schema. Set `map_version` to 1. Under `/maps/{id}.v0001/` create `{id}.scmap` and `{id}_{scenario,save,script}.lua` along with the local images described in [the painting specification](../changes/2026-12-26-paint.md). The metadata title and description are original. Army initialization uses the existing scenario utilities. Add no scripted orders, timing, force spawns or balance changes.

## How to build an independent layout

Use [the construction rules](design.md) and [palette values](palettes.tsv). The plan, orientation, seed, fields and palette are new design inputs. Do not read a stock map, preview, marker, script or archive to generate any of them. The catalog contains all external numbers needed by the generator. Read colors as red, green and blue hexadecimal bytes. Coordinates in the construction rules are in terrain cells. The generated field determines the artwork and every placed object.

## What this can demonstrate

| Check | Required evidence |
| --- | --- |
| Inventory | 54 unique source keys, local IDs, titles and scenario paths. No overlap with the stock namespace. Cross-check every measured column with the index. Verify 277 players at capacity, 3,204 mass sites and 175 hydrocarbon sites. |
| Placement | Flat, above-water pads at every home and resource site. No site closer than five cells to any other site in both axes. Four local sites per player. Distinct positions and valid marker references. Every army has a dry route into the land network. |
| Terrain | Correct header, water, albedo and masks at all five sizes. Heights have the requested range and actual relief. At least one point on each side of the waterline where the profile is wet. Both dry exceptions have no flooded vertices. |
| Engine | Start the actual engine on each map, at full capacity. Check that the selected path, roster, seat order, correct factions and native game state are present. Compare live states and scheduled checks through an independent replay. Report the interval and any setup warnings or early ends. A loading screen is insufficient evidence. |
| Stock parity | A separate, stricter test needs both clients to accept the same game through their normal lobby and agree on state, commands, checks, victory and reciprocal playback. None of the aggregate tests proves this. |

The pack changes terrain, path costs, visibility, starting positions and placement of resources. It does not reproduce the original reclaim props, neutral units or civilian behavior. An exact stock replay depends on that original world. Keep the new scenarios out of any stock-score or replay-equivalence totals.
