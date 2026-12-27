# Build the paired beam controls as sim-35

**Historical trial A failed the firing test.** Use the [corrected
aft design](2026-12-27-aft-aim.md) for the public sim-35 build.

The [single-mesh trial](2026-12-27-beam-pairs.md) restored 67 live
updates on final1. Build that candidate as an experimental opt-in
edition from sim-34. Keep the default at sim-32 and the existing
native negotiation profile at sim-34. Keep all selectors, runtime
inputs, rules, skins and scenarios unchanged. Keep the
[three opening clips](2026-12-27-root-motion.md) unchanged too.
Moving the three bindings changed 185 and 166 live updates in
the two groups without restoring any.

## Construct the two chains on each barrel

These are original design values for the 19-control level-zero
XES0307 only. Read both tables as binary32 local offsets and
rotations. The first two position rows use Front and the last
two use Aft. Never add an animation track or change an index.

| Pair | Support WXYZ | Terminal WXYZ |
| --- | --- | --- |
| Front | 0.9999999403953552, -0.00011861324310302734, -3.000100079475487e-8, -3.5424663202832107e-10 | 1, 0.0001186728841275908, 3.000127790642182e-8, 5.751177659107931e-11 |
| Aft | 0.9999992251396179, 0.0012476444244384766, 0, 0 | 2.429282053295623e-10, 1.9470701317914063e-7, -0.9999999403953552, 0.00000402467458116007 |

| Barrel | Support | Terminal | Support XYZ in model units | Terminal XYZ in model units |
| ---: | ---: | ---: | --- | --- |
| 4 | 8 | 14 | -0.4585864245891571, 0.7822155356407166, 53.711158752441406 | -0.7168927788734436, 3.57401442527771, -52.343971252441406 |
| 4 | 9 | 15 | -10.109498977661133, 0.4645133912563324, 2.020038604736328 | 11.345258712768555, 3.879455804824829, -0.6527705788612366 |
| 6 | 10 | 17 | 10.174723625183105, 4.394616603851318, 20.074928283691406 | -11.44715404510498, 0.9920856356620789, -37.801170349121094 |
| 6 | 16 | 18 | -0.14259643852710724, 2.8100924491882324, -5.511897563934326 | 1.3083572387695312, 2.640436887741089, -12.21837043762207 |

Confirm the four supports are unused root lugs. Each terminal
must be a leaf on the indicated barrel. Reject existing children,
weights, tracks or a caller of a support. Keep the neutral unrotated
barrels. For a row with translations u, v and rotations a, b, set
the support's parent to the barrel and the terminal's parent to the
support. Set the support's neutral position to the barrel's rest point
plus u. Set the terminal's neutral position to the support's rest
point plus the vector part of unit(a) × (0,v) × conjugate(unit(a)).
Normalize by dividing by the Euclidean norm. Use a and the Hamilton
product a × b respectively as neutral rotations. Perform these rest
calculations in binary64, then use the
[full bind](2026-12-26-full-frame.md). The only permitted byte changes
are within the first 100 bytes of those eight 108-byte joint records.

The choices came from [public gameplay coordinates](../reference/fixtures/T83/flight-observations.tsv)
on the three design headings. We split the rotation across two
controls and adjusted the signed, rounded terminal components.
For translation, one heading left ambiguous rounding at other
headings. For each candidate support we subtracted its predicted
world position from the target and solved three independent axes
for the terminal. We used near X and Y and east X at tick 8, then
checked all nine design readings with [T82](../reference/fixtures/T82/frame.mjs).
The frozen tables give 107 of 108 positions and 144 of 144 direction
components. West, excluded from selection, gives 28 of 36 and 34 of
48. The largest west errors are 1/65536 world unit and 2⁻³⁵
respectively. Preserve these misses. No gameplay reading or solver
is an input to generation.

## Verify the implementation

Apply the [sim-34 reconstruction](../reproduction/sim-34.md) with
sim-35 selected, its complete change set in the brief and a single
replacement row after sim-34 in the installer. Reject an earlier
mesh, a stale manifest and any unrelated change. The following
SHA-256 predictions use the isolated mesh and the sim-34 ledgers.

| Scope | SHA-256 |
| --- | --- |
| 224,636-byte ship | `8648616a22bb437349a2d536c7d48364022b9605813105855d4d27b6b434f6c4` |
| 6,295-file generated ledger | `be0e57f2c6b3779b3937968bcd70089268992addcf82189df7922547ec5d52c0` |
| Independent installation | `177b6b10be3ea948492eab516b4945b022025e49c1b1e43ceae00344273953f6` |
| Historical launcher build | `e5175fbacbc0dc1d184521224e64b4880832fac2204906bd122bf8525aeaccdc` |

Repeat [T114](../reference/fixtures/T114/method.md) from the complete
installation without a mesh overlay. Expect the first four weapon
objects to match through beats 5–12, then again at 50–60 except the
third after 51. Require 904, 56, 103 and zero differing live entries
in recording order. Verify the same reports, registration, access,
entry order, common tail and any excess delivery separately. Reject
any lost match or any other actor changing relative to sim-34.

Before promotion run both builds with the [T113](../reference/fixtures/T113/method.md)
local water field and seats. Keep both commanders at home. At tick 5
place a held ship at X 112, Z 192 on the water at a new heading.
Use heading π. Check idle positions at 8 and 12. Permit a preliminary
held sim-34 run to identify the two weapons by their T06 muzzle
names, the allowable layers and ranges, and the four object IDs by
observed births. At 16 add a held enemy broadside at positive X.
Prefer UES0302 at X 132, Z 192 if the public weapon fields admit
water at range 20. Otherwise select an admitted layer and a range
strictly within both limits. Use the same choice in both builds. At 30 set
fire state 2 and issue a normal attack. Observe through 218. Check
parent and launcher, distinct finite endpoints, changed aim, target
selection and active beams. Require shooter-attributed damage and
compare turn and hit timing separately. Aiming alone cannot establish
damage per barrel. Preserve failed placements or inaccessible readings.
Keep the edition experimental if any condition remains open.
