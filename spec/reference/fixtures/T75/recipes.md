# Independent attachment recipes

These are trial designs for [T75](README.md). Start with the
[sim-30 description](../../../forms/sim-30/edition.json). Only the two
independent level-zero meshes named below change. Keep their artwork,
joint labels, parents and skin weights. Use the same clips throughout.
Use the supplied [mesh encoder](../../../forms/reproduction/reproduce.mjs).
Keep every computation independent of match, position and input.

## Centered helper

The unit at the far end of the factory pair has an X quaternion
component about 0.00000004774 below the previous one. Both have
the same location. Relative to the parent's scalar near 0.5664,
this difference is about −0.0000000843. A trial with a negative
pitch on the attached helper increased the reported X component.
The reverse pitch gave the intended response.

Let d = 2⁻²⁴. Use scalar-first (w, x, 0, 0) rotations. For UEA0001
leave the translations alone. At joint 0 use (1 − d, −√2 d) for C01,
(1 − d, √2 d) for C02 and (1, √2 d) for C03. Leave this helper
unchanged from sim-30 for C20. Use C02 on the other trials.

## Turret

XSB2301 has a public uniform scale of 0.06. At zero heading, after
attachment, the beam's observed world offset is approximately
(0.37738, 1.080008, 0.363482). It faces almost forward. The engine's
aim controller already supplies a small downward pitch. Move the
authored control points so the lateral and forward offset is distributed
over the barrel and tip. Adjust the pivot only where needed. Compare
the public endpoint under repeated heading changes, allowing the engine
to round each successive operation. Only the final endpoint and the
independent geometry are observed. The data cannot identify a unique
mount.

For C01, C02 and C03 leave XSB2301 unchanged. For the remaining
proposals take the following offsets in world units. Each tuple is
relative to the previous control, starting at the root. Divide each
component by decimal 0.06, then round to binary32. Leave the separate
panel at 2 alone.

| Trial | Turret 1 | Barrel 3 | Tip 4 |
| --- | --- | --- | --- |
| C06, C07, C08 | 0, 0.925, −0.04 | 0.37738, 0.155, 0.29 | 0, 0, 0.113482 |
| C09 | 0, 0.925, 0 | 0.25, 0.155, 0.2509825 | 0.1273801, 0, 0.1125 |
| C12 | −0.28, 0.925, 0.233 | 0.2922, 0.155, 0.01718221 | 0.36518007, 0, 0.1133 |
| C20, C32 | 0, 0.925, −0.000008 | 0.33830997, 0.154987, 0.06184562 | 0.0390701, 0, 0.30164474 |

Set rotations in the same WXYZ convention. I means identity, S means
(1 − d, 0, 0, 0), P means (1, d, 0, 0) and N means (1, −d, 0, 0).

| Trial | Root | Turret | Barrel | Tip |
| --- | --- | --- | --- | --- |
| C06 | I | I | I | I |
| C07 | I | I | I | S |
| C08 | S | I | I | I |
| C09 | I | S | N | P |
| C12 | P | S | N | I |
| C20, C32 | I | S | N | P |

C09 and C12 used the same first eight placements for development.
C12 moved the turret pivot laterally and split the lateral distance
over two further controls. The first [validation](validation.md)
showed that this did not generalize. C32 keeps the yaw axis centered
laterally and limits the longitudinal setback to 0.000008 world units.
It uses all 16 earlier placements as development data and only the
[reserve](reserve.md) for independent evaluation.

## Binding

For each changed mesh, recalculate the rest data in index order. Round
each local quaternion component once to binary32. Leave normalization
to the engine. Start with parent position (0, 0, 0) and pitch 0 at the
root. For each control with local translation (x, y, z) add
(x, cos(a)y − sin(a)z, sin(a)y + cos(a)z) to the parent's rest
position, where a is its accumulated pitch in radians. Set the child's
pitch to a + 2 atan2(qx, qw). Use binary64 before the encoder writes
the inverse bind. Keep all parts, triangle indices and vertices intact.
Recheck the encoded bytes against each measured file. Different pivot
positions can affect motion even if all vertices are identical at rest.
