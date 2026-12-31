# T573 · UEF opening and wreckage controls

Generate the four `defense` jobs with the [paired runner](../../../../tools/differential/README.md).
Use [T570](../../../changes/2026-12-31-defense-transfer.md) for the
identities, controls and observations. Replay each untouched journal
on the installed sim-115, then with each cumulative [T573 change](../../../changes/2026-12-31-defense-poses.md)
in a fresh diagnostic layer. Resolve ordinary and observed recordings
separately. A changed source, reordered call, unmatched interval,
changed script or missing control disqualifies the comparison.

| Profile | Tactical differences | Strategic differences | Total |
| --- | ---: | ---: | ---: |
| base | 910 | 546 | 1,456 |
| owners | 236 | 280 | 516 |
| motion | 55 | 20 | 75 |
| props | 0 | 0 | 0 |

The first difference on each observed recording is X at tick 5.
Rest controls alone expose a different direction at tick 6. The
opening tracks remove all differences on the live units. The remaining
75 readings are on props, including three actual emitters. The
per-slot inverse frames remove those differences too. Keep the
1,344 periodic readings and eight neighboring samples at launch
separate from the seven live damage emitters, two visibility calls
and 20 transfer samples. All five actual births already matched.

Each profile covers 8,024 live states, 164 scheduled and stored checks,
50,456 ordered entries and 15,595 events. Both ordinary jobs passed
on the baseline. The reference self-read and candidate have a shared
startup diagnostic. Post-cap view and entry tails differ on every job.
No strict match or recovered ordinary desync is claimed.

## Tables

* [Trials](trials.tsv) pins each script, reference manifest, recording,
  installed manifest, layer and ordered event stream. The live interval
  ends at the cap. The four trailing counts keep later differences.
* [Files](files.tsv) identifies all overrides per profile. [Loads](loads.tsv)
  records which files the reader actually used.
* [Stages](stages.tsv) partitions events. [Uses](uses.tsv) identifies
  the applicable unit and consumer. [First](first.tsv) retains the first
  unequal row in each affected stage. Differences count rows once
  regardless of the number of unequal fields.

See [ledger tests](../../../../tests/differential-emitter-ledgers.test.mjs)
for the native receipts and per-consumer reconciliation.
