# T384 · Shield pilot on sim-93

The [first eight comparisons](pilot.tsv) use [the T384 inputs](requirements.md)
and installed manifest
`59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5`.
All four ordinary/probe pairs preserve behavior. All eight receivers
experience the intended contrast on both providers.

**The first live failure is at completed state 64 in all four static jobs.**
The first unequal entry is update `10000004`, with reference digest
`54de6ec705579fd7` and sim-93 digest `082c5667ff0c4bfd`.

| Condition | Runs | Live matches | Different states per run | Different checks | Different ordered markers, ordinary / probe |
| --- | ---: | ---: | ---: | ---: | ---: |
| personal on | 2 | 2 | 0 | 0 | 0 / 1,320 |
| personal off | 2 | 2 | 0 | 0 | 0 / 7,752 |
| static on | 2 | 0 | 9 | 0 | 0 / 348 |
| static off | 2 | 0 | 30 | 0 | 0 / 348 |

Of 3,208 live states and views, 78 differ in each stream. Of 86,632
entries, 78 differ. All 72 checks arrived and matched. All four ordinary
marker streams agree. Zero runs match strictly including tails.

## Projectile identity and pose

In each static probe, entry ID `10000004` in hexadecimal is projectile
268435460 at script tick 64. UEL0101 entity 5 fires launch serial 4
through weapon 1, Turret_Muzzle, at UEB4301 entity 1048580 in the
X 236 lane. The [exact world readings](first-shot.tsv) agree between
the two conditions for each provider. The shooter's body and slot 0
agree across providers. Slot 1 has a differing forward direction.
Slot 2 then differs in Z. Slot 5 and the projectile agree within each
provider on XYZ and differ between providers. Both velocities are zero
at creation. The projectile WXYZ values differ too.

The first static probe difference at script tick 5 concerns UEB4202
slot 1 in another lane. The sampled shot localizes the first live
failure. It does not establish which input to the aim calculation
causes that failure.

## Shield observations

Five powered receivers report a shield damage callback with charge
loss and no initial hull loss. UEL0303, UAL0202 and UAL0303 instead
report a unit damage callback with an equal charge debit and unchanged
hull on the first hit. Each receiver is targeted by three projectile
births per condition. The powered UEL0303 returns after depletion at
221. All eight disabled receivers take hull damage and regain sustained
active shields starting at 232. No shield health, damage callback or
launch selection difference explains the differing birth coordinates.
These results apply to the tested inputs through the cap.
