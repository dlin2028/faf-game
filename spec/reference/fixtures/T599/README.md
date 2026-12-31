# T599 · Ten to sixteen Neroxis starts

Follow the [seed and setup recipe](../../../changes/2026-12-31-neroxis-seats.md)
with the [T525 generator and runtime](../T525/README.md). All four
first choices produced 512 × 512 fields without a larger fallback.
The two recorded generations and a separate Player preparation agree
on 28 files totaling 18,520,020 bytes. Compare the [full generated
identities](fields.tsv) and the seven exact file rows in each map
recipe. Preserve each decimal seed as a string.

| Field | Mass | Hydro | Placements | Blocking | Empty army groups | Odd starts |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Ten](10/map.json) | 120 | 10 | 1,870 | 10 | 50 | North |
| [Twelve](12/map.json) | 120 | 10 | 1,574 | 6 | 12 | North |
| [Fourteen](14/map.json) | 140 | 10 | 2,206 | 6 | 14 | North |
| [Sixteen](16/map.json) | 160 | 12 | 1,672 | 6 | 26 | South |

Keep all empty groups in save order. Count actual starts from the
scenario. Additional army records ARMY_17 and NEUTRAL_CIVILIAN
are present regardless of occupancy. Each numbered pair sums to
(512,512) on XZ. Use the measured mass and hydro rows. In particular,
Ten and Twelve have equal counts. No-rush radius is 50 with no offsets.

The [input identities](source-identities.tsv), [prop requirements](required-props.tsv)
and [texture requirements](required-textures.tsv) accompany the
per-field placement and terrain measurements. Blocking boulder01
has a different root rotation on Ten, Twelve and Fourteen. The
reference quaternion in WXYZ is (0.7071067690849304, −0.7071067690849304,
0, 0) and the independent root is identity. Position and scale match.
At Ten each of blocker ordinals 1869 and 1870 shares its XZ with
another placed prop. Keep the separate identities in any reclaim
comparison. Matching placements alone cannot establish collision,
resource or timing behavior.

[Eight setups](setups.tsv) use the [measured rosters](rosters.tsv)
and [typed options](settings.tsv). The odd cases leave the last
start vacant. A [static acceptance check](static-checks.tsv)
rejects over-capacity, substitution, relabeling and partial input.
The [seven-map installation](../T600/README.md) verifies local
selection. Compare actual games and recordings separately.
