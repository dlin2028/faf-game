# T502 · Installed sim-107

Use the [build receipt](../../../reproduction/sim-107.md) and
[paired runner](../../../../tools/differential/README.md).
Keep the same pinned engine, command streams, generated scripts,
match seeds, settings and fields. Use the installed Historical
manifest without overlays. Verify [every recording](recordings.tsv)
against its own reference, including the earlier [T493](../T493/README.md)
set. All 836 ordinary and observed pairs agreed on common behavior.

## Recovered cases

The [Cybran cargo losses](../T500/README.md) diverged in both
ordinary and observed runs. With one preceding scout the first
unequal live state was 273. With three it was 274. The first
unequal scheduled check in both cases was 300. All four now agree.
Both zero-scout controls remain synchronized. The change restores
906 states and views, 18 computed checks and 22,330 unequal
markers. No native mismatch remains in the six recordings.

The [commander cases](../T498/README.md) already matched on live
state. All 17,771 unequal markers now agree, including the socket
observation at missile creation. The projectile birth itself
agreed in both editions.

## Coverage and remaining differences

The [comparison](comparison.tsv) covers 783,116 states and views,
17,188 scheduled checks, 10,549,910 ordered entries and 6,120,160
script markers. There are no first live differences or unequal
ordered observations on sim-107. Nine scheduled reports were
absent in the recordings. All corresponding computed checks matched.

Of 27 prior strict passes, 21 remain and six [lost agreement](tails.tsv)
on the presence of views or entries beyond the cap. Three other
recordings gained strict agreement. In total 25 runs match every
tail and 24 meet the complete comparison including stored reports.
These finite intervals do not establish full game outcomes.

The [operation register](operations.tsv) covers all 675 IDs. Of
6,133 applicable operations, 2,301 matched, 100 were blocked and
3,732 are untested. This run exercised 603 IDs. The [structural
audit](sim-107.json) groups 382 unequal or unavailable paths under
314 first differences. Of these, 18 groups affect ten models
loaded in T246. The 124 observed action paths with channel
differences need further tests. These counts do not establish
runtime divergence.

Separate aircraft water trials on sim-107 found unequal states
starting at 19, 31 and 39. Those cases are outside this portfolio.

## Air transport

All [69 ordinary recordings](unique-ordinary.tsv) agreed on
31,809 live states and views, 690 checks, 387,534 ordered entries
and 546 markers. The [20 observed runs](verified-totals.json)
matched all 4,385 sampled poses and 72 projectile births. These
cover the tested landings, mixed loads, releases and shots.
