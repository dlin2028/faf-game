# T101 · One file switches the Outer Beacon prefix

Changing just UAA0203 level zero from sim-31 to sim-32 reproduced
the newer live states and checks through 14,450. Restoring only
that file in the full newer background reproduced the older
streams. All nine servers followed one of the two historical
prefixes exactly.

| Test | Files taken from sim-32 | Matching prefix |
| --- | --- | --- |
| B | None | sim-31 |
| T | All seven | sim-32 |
| E | All six effect files | sim-32 |
| C | UAA0310 | sim-31 |
| split1a | UAA0203, UES0202, URS0201 | sim-32 |
| split1b | Both URA0104 levels and XSL0303 | sim-31 |
| split2a | UAA0203 | sim-32 |
| split2b | UES0202, URS0201 | sim-31 |
| reverse | All except UAA0203 | sim-31 |

## Read the comparison

Follow the [method](method.md), [seven model identities](../T85/ordinary-models.tsv)
and [arm ledger](arms.tsv). A suffix after a unit denotes its
zero-based detail level. Use B for every unlisted file. The first
two servers independently repeated the historical [T81](../T81/fresh.tsv)
and [T86](../T86/compare.tsv) prefixes. The file combinations
selected by the split are diagnostics only.

The parents agreed through 14,399. All 51 states from 14,400
through 14,450 differed. The two checks at the ends of this
interval also differed. Classifying each hybrid through 14,400
correctly predicted the remaining 50 states and the last check.
The reverse prediction of B for the entire interval was fixed
before launch. A progress check displayed its last state before
the separate verifier ran. Treat reverse as confirmation of that
earlier fixed prediction, without claiming a second blind holdout.

The first B receipt check stopped before classifying the streams.
It expected a statistics record on a forced stop. A separate
review of the same bytes required the null statistics field,
eight ordered identities with empty results and every other stop
condition. Both the rejection and the second decision remain
part of the evidence. No server was repeated to resolve it.

The revised receipt check by itself could still accept missing
historical statistics or a stopped outcome with absent or array
statistics. Require independent checks. All nine actual stops
had null statistics and empty results. Both historical records
had eight matching AI statistics rows. The separate verifier
checked these cases, all 63 selected model files and 39 negative
controls.

## Recording gaps and notices

Each [recording](recordings.tsv) contains one server source
selection, 14,451 advances and 289 scheduled reports in order.
The final 14,450 report is absent in every case. All earlier
[positions](reports.tsv) are valid. All nine report sequences differed.
The last present report always covered 14,400 after 14,404 advances.
The headers of all eleven recordings matched over 3,587 bytes.
The source selection and first 14,450 unit advances agreed over
101,154 bytes after separating reports. Do not count an absent
report as a changed state or classify these as strict replays.

All five B-like servers reported two unknown `Turret_Muzzle04`
requests. The other four reported none. The 17 remaining warnings
in each included the pre-existing preferences fault, nine
discarded-object faults and one transport fault.
[T100](../T100/findings.md) identifies the corresponding emitter
and projectile requests on a complete sim-32 playback.

These [checks](factor.test.mjs) establish file sufficiency on the
tested prefix and restoration in the opposite background. The
[authored change](../../../changes/2026-12-26-effect-names.md)
affects a name, a parent and a rest point. Distinguishing their
effects needs an independent intervention and evidence of call
timing. No inference follows for the natural finish, a different
map, an ordinary peer or the lobby service.
