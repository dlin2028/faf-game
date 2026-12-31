# T608 · Ferry beacons and submerged replacements

Use the [helper requirements](../../../changes/2026-12-31-helper-roles.md)
for the 24 [existing script and replay identities](existing.tsv).
Replay the original 20 ferry trials and the east and west XRB2309
pairs with [sim-119](../../../reproduction/sim-119.md). Run
`node --test tests/differential-route.test.mjs tests/differential-coastal.test.mjs tests/helper-roles-119.test.mjs`.
The [installation results](installed.tsv) preserve the ordinary and
instrumented arms and both reference digests. They reuse 24 of
[T606's 1,904 recordings](../T606/recordings.tsv).

All 20,824 live states and views, 440 checks, 235,760 ordered
entries and 102,689 markers match. All 12 pairs agree internally.
After the limits 164 views and 1,628 entries differ. No strict pass.

The [role results](roles.tsv) add four distinct [origin beacons](routes.tsv)
and the [entry](deploy.tsv) that produces the submerged replacement.
The precursor XRB2308 has no observed native lifetime. XRB2309
appears at completed beat 5 and is uniquely selected at script
tick 6. Preserve that distinction when reporting the two attacks.

The [access screen](access.tsv) lists the 75 IDs without a matched
operation in T598 and T606. T606 has observations for 605 IDs.
Only 600 have a match. This screen and the four [T609 helper roles](../T609/README.md)
supply one observed role each for nine more. They leave 66 with
no matched operation. The routing notes describe the inspection
scope. Lack of an identified producer does not establish impossibility.
Keep the historical summaries unchanged.
