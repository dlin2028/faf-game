# T581 · Three sim-116 matches and twelve playback checks

Repeat the [two-provider exchange](../../../changes/2026-12-31-three-fields-116.md#t581--replay-exchange)
with [the T580 installations](../T580/README.md). Both writers
and both readers used the same map inputs and the pinned scfa-re
revision. Play each recording once on each installation. Always
verify the source manifest and recording identity before selecting
the playback provider.

| Receipt | Seats | Live states | Checks stored | First unequal byte | Reports at different advances | Models read |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Plateau](default.json) | 2 | 6,256 | 126 | 4,654 | 96 | 54 |
| [Six](sixseed.json) | 6 | 13,340 | 267 | 5,779 | 182 | 165 |
| [Eight](eight.json) | 8 | 16,900 | 338 | 6,433 | 278 | 228 |

Each writer set matched 36,496 live states and 731 checks.
The first difference in report placement occurs at beat 150
on each field. All 556 shifted reports retained their authority,
beat and digest. Plateau recorded 10 additional advances on
Player and 13 on Independent. Both six-seat writers and both
eight-seat writers stopped at the outcome. No player commands
were issued in these AI cases.

Each playback matched the corresponding [Plateau](../T531/default.json),
[Six](../T541/sixseed.json) or [Eight](../T548/eight.json)
reference through shutdown, including two additional states.
All four Eight playbacks also match one further check at 16,900.
In total the twelve reads matched 146,008 states and 2,928 checks.
All army results match, with winner 2 on each field. The six
native recordings retained their hashes. Both installations
passed a repeat inventory check.

Keep the shared diagnostics in the receipts. Six logged two
AI faults and two failed location lookups per side. Eight logged
one AI fault, one other fault and three failed location lookups
per side. The reader is shared, the provider mounts are explicit
and the maps are local. Service delivery, public host and guest
negotiation and reciprocal playback through the ordinary clients
remain open.

## Repeat

Use the T580 installations. Give each case its own empty output
location. Run from the project root in PowerShell.

```powershell
foreach ($case in 'default','sixseed','eight') {
    $output = Join-Path $Results $case
    node tools/syrtis-exchange.mjs $Player $Relocated $output $case
    if ($LASTEXITCODE) { throw "exchange failed for $case" }
    node tools/syrtis-exchange.mjs $Player $Relocated $output $case --review
    if ($LASTEXITCODE) { throw "review failed for $case" }
}
node --test tests/syrtis-three-exchange.test.mjs
```
