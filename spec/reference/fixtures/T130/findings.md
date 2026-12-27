# T130. The name changes every comparison, and the parent and point still matter

Changing only slot 10 from `Lug10` to `Turret_Muzzle04` changed the live
history in **all four** matched comparisons on Outer Beacon. The
[forecast](method.md) that the new name alone would reproduce J failed.
N, R and H each gave a different history from B, J and one another.
Every arm with `Lug10` matched B. Both streams gave the same verdict at
each cutoff.

## Five histories, then three groups of equal samples

All eight fresh servers agreed through state 14,399 and check 14,350.
At 14,400 the state and the check each split five ways. The
[groups](windows.tsv) describe equality at **every** scheduled sample in
the interval. Matching again leaves the earlier differences intact.

| States, inclusive | Checks in that interval | Equal samples within each group |
| --- | --- | --- |
| 0–14,399 | 0–14,350 every 50 | All eight |
| 14,400–14,416 | 14,400 | B P U V · J · N · R · H |
| 14,417–14,450 | 14,450 | B P U V · J H · N R |

The [arm ledger](arms.tsv) scores the published predictions at 14,400
and 14,450 inclusive. `third` means neither control matched the full
prefix. Of the six variants, P, U and V matched their forecast at both
cutoffs. H matched J again at the last check, so checking only that
value would miss a failed prediction.

| Factor changed alone | Pairs | Unequal states per pair | Unequal checks per pair |
| --- | --- | ---: | ---: |
| Label | B–N, U–R, V–H, P–J | 51 | 2 |
| Parent under Lug10 | B–V, U–P | 0 | 0 |
| Parent under the new label | N–H, R–J | 51 | 2 |
| Point under Lug10 | B–U, V–P | 0 | 0 |
| Point under the new label | N–R, H–J | 17 | 1 |

Of [all 28 pairs](pairs.tsv), six agreed throughout, 20 differed at
every state and check from 14,400 through the cap, and two recovered.
Every unequal interval began at 14,400. The two recoveries occurred at
state 14,417 and the next scheduled check, 14,450. Only the 12 pairs
above isolate a factor. At the old point, attaching the rounded local
position to the barrel also changes the reconstructed Y by 2⁻²⁷ model
units. This qualifies N–H and B–V. R–J and U–P test the parent at the
new point. The same pattern holds there. These are rest calculations.
They cannot determine the orientation in motion.

## What the readers observed

Each reader made one [data read](access.tsv) and one separate metadata
lookup of the selected `/units/uaa0203/uaa0203_lod0.scm`. The manifest
contains a single matching basename. For the two target methods require
that model, blueprint `uaa0203`, argument 2, the extended rule and the
exact string `Turret_Muzzle04`. The [request counts](requests.tsv) keep
every combination observed on this model, including calls without a
reported blueprint. The following positions count observer rows from one.

| Arms | Attached emitter | Weapon projectile |
| --- | --- | --- |
| B, P, U, V | Error at 2,299,100 and 2,301,149 | No matching request |
| J, N, R, H | Slot 10 at 2,299,100 and 2,301,154 | Slot 10 at 2,299,102 and 2,301,156 |

Both predicted outcomes for the new label held in all four arms. With
`Lug10`, the two emitter errors accounted for every selector error.
The projectile lookup on that label remains unobserved. The first
three muzzle labels each gave two emitter and two projectile hits at
their own slots, 7, 8 and 9. The model had 44 numeric requests under
`Lug10` and 46 under the new label. None used numeric 10. No other model
requested the target string here. A shared label and slot on XAA0305
would not identify this receiver.

The [eight traces](queries.tsv) contain 18,517,292 operations. The
ordered UAA0203 rows, including their positions, agree across the four
new-label arms despite their four distinct live histories. J and H have
identical complete traces. N and R also have identical complete traces.
Comparing those two groups by row number gives 8,001 differences outside
the target rows, starting at 2,301,459. The [changes](query-changes.tsv)
also count added, lost and repeated requests by their first seven fields.
An inserted operation can move many later ordinals.

These observations identify playback lookups. They do not establish
successful creation, a projectile in flight, a hit or damage. The server
has no corresponding file or selector trace. An ordinal, warning or
recording position cannot date a call. Identifying the operation at
14,400 would require a separate observer with stable actor and army,
native update and publication order and an unchanged ordinary history
and untimed trace. **The operation at 14,400 remains unattributed.**

## Fresh controls and stopped recordings

The test used the [fixed inputs](inputs.tsv), nine ordered FAF 3840
packages, the ordinary hooks, eight AI seats, seed 4165, speed 10 and
default lead. Each arm used the sim-31 background. From sim-32, restoring
the [seven older files](../T85/ordinary-models.tsv) gives B. Replacing
only UAA0203 level zero in B gives J. Independent reconstruction matched
all eight model and manifest digests. Each manifest has 6,481 entries.
The [method](method.md) fixes the launch order, model layout and
isolation requirements.

B and J matched the complete published [T101 streams](../T101/arms.tsv)
for B and split2a respectively. In both comparisons, 273 of 289 delivery
positions changed against the [earlier positions](../T101/reports.tsv).
Each [older receipt](../T101/recordings.tsv) still lacks the 14,450
report. Neither older recording was available. These two historical
gaps remain separate from the eight new ones.

All 24 processes exited zero. The eight servers stopped by request at
14,450, each with eight ordered AI identities, empty result strings,
null statistics and no game end. Each [recording](recordings.tsv) has
a common 3,587-byte header, one selection of source zero and 14,451 unit
advances. Removing reports leaves identical input through advance
14,450 and one further advance. There were no player orders. The last
command was an advance.

Each writer stored 289 of 290 scheduled checks. All 2,312 delivered
reports matched the live values. Startup preceded the first advance.
Delays ranged from zero to 20 advances. Between any two recordings
177–222 reports changed position. The last report covered beat 14,400
after 14,406–14,409 advances. **All eight recordings lack report 14,450.**
A computed check cannot fill the gap. None qualifies as a strict replay
or supplies a natural result.

Both readers ran at focus −1 with selector capture enabled only on the
observer. Each reproduced all 14,451 [live states and 290 checks](streams.tsv)
including 14,450. The [stopped rule](../T33/stops.md) gives 14,454
reader states. Each pair agreed on all three extra states and had no
extra checks, crash, desync, mismatch or game-end event. Both readers
registered the complete [5,334 entries](../T02/registry.tsv) in order.
Within an arm only metadata counts varied between reader access
summaries, on zero to three keys.

The [warning order](warnings.tsv) matched across all three roles within
each arm. Each process logged one profile startup warning, one preference
fault, nine discarded-object faults, one transport fault and five other
warnings. The four `Lug10` arms each added two selector warnings at
positions 16 and 18 after excluding startup. No process failed admission.
The prediction failures and the strict recording failures remain in the
comparison. These results concern this local prefix only. They establish
no original transform, peer outcome, natural finish or release candidate.

## Recheck the tables

Run `node --test spec/reference/fixtures/T130/evidence.test.mjs` with
Node 24 from the project root. The [tests](evidence.test.mjs) rebuild
the eight meshes from the two public designs, derive the pairs from the
equal groups and check the published receipts. They require no installed
game. Private process outputs and recording bytes remain outside the
fixture.

* The two static checks rejected 124 single-byte changes and, separately,
  56 wrong-arm substitutions plus 21 layout, geometry or manifest faults.
  A separate recount rejected 40 synthetic controls including lost
  failures, a different receiver or argument, numeric 10, reordered
  registration, an incorrect stop result, a changed reader tail and
  credit for a missing report.
* A dash means absent or inapplicable. [Report positions](reports.tsv)
  count prior advances. Pair byte positions are zero-based in the whole
  recording. Input changes exclude reports. Each listed sample interval
  is inclusive, with step one for states and 50 for checks.
* Use SHA-256 on closed files. For derived rows use UTF-8, tabs between
  fields, one LF per row and no header. Tail hashes cover beat and value.
  Position hashes cover beat and prior advances. Delivery and comparison
  hashes use the [T110 conventions](../T110/a29.md). Selector position
  hashes use one ordinal per line. Target and remainder hashes prefix
  each nine-field row with its ordinal. The warning hashes omit startup.
  The second also omits selector warnings. Access hashes use normalized
  operation and path keys as in T110.
* The combined fixture digest covers the twelve TSV files in filename
  order, with LF line endings. It identifies the screened observations.
  Rechecking the native measurements requires the private inputs.
