# Tactical launches, recoil and moving fire

Admit the nine paths below from observed projectile creation
under the [V2.1 weapon contract](../v2/README.md#weapon-queries).
Use the [T223 controls](../v2/weapons/controls.tsv). Decode
unscaled XYZ from modelXYZ and WXYZ from the last four
scaledXYZ_WXYZ words. Apply display scale once. Retain the
declared number of slots, all passive sockets and the
independent geometry. Keep unrelated weapons and LODs unchanged.

## Tactical ground orders

Use the [seven actual shots](../reference/fixtures/T224/launch.tsv).
The launcher at (112,16,48) faces positive Z and fires at
(112,16,176). Seed one tactical round per tested rack. Leave
orders, timing and flight to the existing controllers.

| Unit | Slots | Required controls | Contribution |
| --- | ---: | --- | --- |
| URB2108 | 15 | Root followed by Projectile01 to Projectile04 at 12, 11, 10, 9 | Static |
| UAB2108 | 9 | Root → Slider 1 → Turret 6 | [91 positions](../v2/actions/uab2108-aopen.json) |
| UEB2108 | 8 | Root → Muzzle 3 | [121 positions](../v2/actions/ueb2108-aopen.json) |
| XSB2108 | 9 | xsb2108 → Projectile 8 | [31 positions](../v2/actions/xsb2108-aopen.json) |

Use relative opening layers on all contributing controls,
including constants. The clock advances in binary32 steps of
rate times 0.1 seconds and clamps at either end. Check the
unpack transition at the firing callback. A prior poll can
still see the launcher opening. These launches have no aim
manipulator. At return, projectile XYZ equals muzzle XYZ and
velocity is still zero. Check projectile rotation independently
of aim. Preserve the separate URB2108 projectile and model IDs.
Only two new clips are required. UEB2108 already loads an
opening. The three observed projectile models already exist.

## Stationary guns

For [UEB2301](../reference/fixtures/T225/method.md) use the chain
0 → Turret 1 → Turret_Barrel 2 → Turret_Recoil 3. Fire at 5, 6
and 4 in that order. Aim through 6 at priority 10. The slider
at priority 11 moves in parent Z. After a complete salvo, the
first observed offset is −0.4000000059604645 world units.
The return speed is 1.4705883264541626 model units per second.
The scaled step is 0.029411766678094864. The projectile has its own initial
rotation. Retain the engine's launch calculation.

UEB2304 uses the chain 0 → Turret 1 → Turret_Barrel 3. Pitch
and aim use 3. Launch from 6, 9, 4, 7, 5, 8 in sequence. Keep
the flotation point and omit recoil. Verify both air contacts.
A call after loss of contact can return no projectile. Compare
only successful births and keep unsuccessful requests in order.

## Moving weapons

For [the three advancing units](../reference/fixtures/T226/method.md),
apply native positive Y heading before negative X pitch. No
action, walk motion or recoil was used in these trials.

| Unit | Slots | Route | Heading | Pitch | Muzzle |
| --- | ---: | --- | ---: | ---: | ---: |
| UAL0101 | 5 | 0 → Turret 1 → Turret_Barrel 2 → Turret_Muzzle 4 | 1 | 1 | 4 |
| UAL0103 | 7 | 0 → Turret 1 → Turret_Barrel 2 → Turret_Muzzle 4 | 2 | 2 | 4 |
| UAL0201 | 7 | 0 → Turret 1 → Turret_Barrel 2 | 1 | 2 | 2 |

UAL0101 can lose its target at launch and reacquire it one
tick later. Its shot is still created. Preserve UAL0103's
spread and UAL0201's use of the firing solution. Leave target
choice, orientation and velocity calculations to the engine.

## Acceptance

Check uninstrumented states, scheduled checks, ordered entries
and views in all ten recordings. Compare the 90 positive shots
with the observed launch controls. Repeat the full regression
suite including T114, T03, T07, AI and transport. Compare
[the roster](../reference/fixtures/T223/method.md) again and
identify changed paths outside this batch. No replay-specific
branch or controller timing belongs in an asset.
