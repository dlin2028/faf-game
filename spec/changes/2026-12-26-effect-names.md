# Sim-32 effect names and medium transport hook

Start with [sim-31](../forms/sim-31/edition.json) and apply the
[carrier change](2026-12-26-full-frame.md) independently. Append the
[five T79 queries](../reference/fixtures/T79/a29-model-queries.tsv)
after the T59 A28 group. Apply the existing checks for exact case,
bounds, conflicting slots and earlier misses. Use only the returned
names and integer slots as new model inputs. The following positions,
parents, appearance and hook design are ours.

## New markers

At level zero, give each new name the slot, parent and absolute point
shown below. Use the [previous envelope and subtraction
rule](2026-12-26-attachment-points.md). Keep the identity local rotation.
The new markers have no children or skin weights. Markers on the
same barrel can share a tip. Keep the former panel entries for
UES0202, UAA0203, URS0201 and XSL0303 in order and assigned to the
root. None of those four entries supplied any vertices in sim-31.

| Unit | Slot | Name | Parent | X | Y | Z |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| UES0202 | 24 | `Back_Turret02_Projectile03` | 5 | 0 | 0.31 | −0.04 |
| UAA0203 | 10 | `Turret_Muzzle04` | 4 | 0 | 0.188 | 0.152 |
| URA0104 | 4 | `Char02` | 0 | 0 | −0.175 | 0.149 |
| URS0201 | 39 | `AA_Barrel_L01` | 5 | 0 | 0.338 | −0.062 |
| XSL0303 | 10 | `Exhaust_Center` | 0 | 0 | 0.49 | −0.41 |

## Transport

On URA0104, move the entire `Attachpoint_Med_Clamp1` from slot 4
to vacant slot 25. Keep the former panel entry for slot 25 in order
and bound to the root. It contributed no vertices. Slot 4 was a hook,
so it contributes no panel entry. Keep all 18 hook names, their order
within each size, their rest positions, their parents and the order
in which the blocks are drawn. At level zero draw the large pair
(1, 2), then the medium group (3, 25, 22, 23), then the small group
(7 through 16, 18, 19). To assign hook names and positions and draw
the blocks, sort by the old slot, using 4, 5 and 6 for 25, 22 and 23
respectively. Keep panel processing and the file's joint records in
physical slot order. Within the medium group, X alternates −0.12 and
0.12, Y is −0.31 and Z advances from −0.18 to 0.18 after the first pair.
Reject any relocation that collides with a measured or assigned slot.

Keep every previous lower-detail prefix length. Only URA0104 level one
includes a newly named marker. Its 13 joints exclude the three relocated
hooks, so all three blocks bind to the root. This is our rendering rule.
T79 tested only level zero.

## Verification

Compare decoded joint records and emitted bytes to sim-31. In addition
to the carrier, expect only the five listed level-zero files and the
single URA0104 level-one file to change. Only the two URA0104 files
may change geometry ownership. Require exactly 48 vertices on each
to change owner from 4 to 25 at level zero or 4 to 0 at level one.
Preserve all other vertex data, triangles, clips and file identities.
Verify the five names at runtime on the [four creation
fields](../reference/fixtures/T79/short.md) and compare plain and observed
reads against each other and against both prior providers. Treat missing
reports as gaps. Neither a successful lookup nor a clean exit proves
agreement on states. Repeat full games and playback on all 54 Atlas
fields as a separate check.
