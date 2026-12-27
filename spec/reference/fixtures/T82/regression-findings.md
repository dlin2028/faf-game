# T82 · Carrier regression on K06 and K07

K06 and K07 each matched the FAF 3840 reference on every live
state, scheduled check, view and ordered entry in these 19 recordings.
The [startup](start.md) and [combat](attack.md) cases confirm that
both models preserve the measured behavior. **These cases do not
exercise an observed aft aircraft.** That placement requires its
[separate turning tests](aft.md).

## Live results

The [case counts](regression-cases.tsv) are identical for K06 and K07.
Count each ordinary pass once per model. Read the restored columns
against the reference, first with control 4 (S31), then with K04.

| Cases | States and views each | Checks | Ordered entries | Restored from S31 | Restored from K04 | Whole-unit samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 startup | 1,132 | 32 | 14,386 | 1,016 | 480 | 675 |
| 7 combat | 2,527 | 56 | 40,609 | 2,492 | 78 | 1,882 |
| Total | 3,659 | 88 | 54,995 | 3,508 | 558 | 2,557 |

Every restored key was an `e 50000000` update. No existing match
was lost. This clears the [five startup discrepancies](start-findings.md)
and the [westorder discrepancy](attack-findings.md). The 88 scheduled
checks previously included 68 mismatches on control 4 and 11 on K04.
All 80 new passes exited 0, without mismatch or crash. The scripted
stops occurred at 60 or 260 for startup and 360 for combat.

The ordinary and observed live streams agreed for each recording.
All 2,557 original samples matched the earlier controls. The two
extended identity observers per model also preserved the
[108 exact parent readings](start-identity.tsv), 54 per child.
All attack health transitions, removal beats and projectile
creation groups matched the [earlier measurements](attack-outcomes.tsv).

## Coverage and limits

The [precision protocol](precision.md) requires evidence of aft
aircraft use. In [final2](../T76/identity-objects.tsv), UAA0303
had parent UAA0310. Here the [startup unit observations](../T24/findings.md)
cover the carrier, ZXA0003 and UAA0310EF. Combat sampled the carrier
and its target. No observer sampled UAA0303. No reader traced a
positive level-zero UAA0303 model access across either new model
or the three archived controls. These cases cannot identify a
functional effect of the change from K06 to K07 on that aircraft.

The assessor verified the 120 earlier receipts and used the
[pinned models](models.tsv), unchanged independent fields and
original offline reader in fresh directories. Positive accesses,
input hashes before and after, the registration order and script
status were checked. Empty had no carrier read. Every other new
pass had one. Each recorded seven warnings and no script fault.
This single-file test leaves combined installation and lobby
verification separate.

## Shutdown and verification

The [reader records](regression-readers.tsv) keep extra rows
separate. No post-stop check occurred. All shared tail rows agreed
against the same-mode reference and within each observer group.
Complete files still differed when one reader wrote more rows.

| Model | Full matches to corresponding reference | Ordinary and observed pairs with full matches |
| --- | ---: | ---: |
| K06 | 20/40 | 12/19 |
| K07 | 19/40 | 10/19 |

Across models, 21/40 corresponding readers matched all five
files. Live SHA-256 combines the T24 state, check, view and entry
digests in that order, each hex string followed by LF. Complete-file
SHA-256 uses the native file digests in the same order with registration
last. Observations use the earlier whole-unit conventions. The
[portable tests](regression-evidence.test.mjs) compare these records
with the earlier tables.
