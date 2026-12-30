# T477 · Installed land and deployment controls

Replay the [unchanged scripts and recordings](recordings.tsv) with the
[paired runner](../../../../tools/differential/README.md) and the
[sim-103 installation](../../../reproduction/sim-103.md). Use the pinned
FAF 3840 reader. Do not mount the isolated diagnostic changes.

## Live comparisons

All 1,418 recordings from 709 ordinary and observed pairs agree with
the reference through their live intervals. The [146 batches](comparison.tsv)
match 645,438 states and views, 14,192 computed checks, 8,475,376
ordered entries and 4,185,386 markers. Six scheduled reports are
missing from the source recordings.

Of the 1,410 recordings with a comparable result on sim-102, ten
regain live agreement and 26 regain ordered agreement. The first
unequal live states were at beats 5, 13 and 91. The new controls
resolve 638 differing states, 12 checks, 3,046 entries and 9,712
events. See the [first unequal observations](first.tsv) and
[changes by case](changes.tsv). Eight recordings for newly available
models have only a first result. Keep those out of recovery totals.
The separate reference failure creating a URB3103 wreck remains open.
Its passive trial measures a narrower behavior.

Only 29 recordings match through both reader tails. Fifteen retain
strict agreement, 13 regain it and one first comparison passes.
All [18 losses](tails.tsv) first differ on the presence of a view
and an entry after the requested cap. Over the full suite, the tail
differences total 9,525 views and 70,514 entries. Keep those differences
in the strict result. [Six interrupted logs](attempts.tsv) lack the
last one to nine markers. Each prefix, live state, check, view and
entry matches its complete rerun. Count the complete attempt once.

## Coverage

The [roster](operations.tsv) covers 675 IDs. The [coverage report](sim-103.json)
records 577 exercised IDs, 2,097 matched operations, 100 blocked
and 3,936 untested. The remaining 487 candidate paths group under
381 first unequal controls. The structural comparison and the live
trials answer different questions. A structural difference alone
cannot establish a desync.

## Transport and longer matches

All [69 ordinary transport recordings](unique-ordinary.tsv) match
31,809 live states and views, 690 checks, 387,534 entries and 546
markers. Four initial logs lacked the final marker. The
[verification summary](verified-totals.json) names each retry.
Twenty observer runs match all three sets of 1,879, 546 and 1,960
pose samples and 22, 21 and 29 projectile launches.

On [S52](S52.tsv) the installed control reproduces the
[satellite trial](../T467/README.md). It resolves differences at
21,502–21,503 and 28,088–28,089. All 34,460 states, 690 checks
and eight timed results agree. [S28](S28.tsv) retains 31,284 states,
626 checks and eight timed results. Both readers also agree on the
two further states. These trials require private stock fields.

Run `node --test tests/sim-103-ledger.test.mjs` to check the
published measurements against the preceding edition.
