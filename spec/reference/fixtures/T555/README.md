# T555 · Exchanging three Neroxis games

The [three-field Player and relocated Independent build](../T552/README.md)
ran the [same three AI setups](../../../changes/2026-12-31-three-field-exchange.md)
under pinned scfa-re. Each installation produced a fresh native
recording per field. Each reader played each recording on its own
installation. All six writers and twelve playbacks agreed with the
corresponding earlier reference through their measured ends.

| Receipt | Seats | Live states | Checks stored | First unequal byte | Reports at different advances | Models read |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Plateau](default.json) | 2 | 6,256 | 126 | 5,421 | 95 | 54 |
| [Six](sixseed.json) | 6 | 13,340 | 267 | 6,180 | 240 | 165 |
| [Eight](eight.json) | 8 | 16,900 | 338 | 6,433 | 309 | 228 |

Each writer set covered 36,496 live states and 731 scheduled checks.
Every report had the same beat, authority and digest. The report
positions account for the byte differences. Both Plateau writers
continued for 12 advances after the outcome. The other four writers
stopped there. Each playback contributed two more observed states.
Eight contributed another check at beat 16,900 in all four reads.
The twelve playbacks covered 146,008 states and 2,928 checks.
No recording changed during playback.

All three cases returned winner 2. Preserve the shared diagnostics.
Six logged two AI faults and two failed location lookups on each
side. Eight logged one AI fault, one other fault and three failed
location lookups. The receipts retain the warning and discard counts.

The first Plateau exchange stopped at validation after the first
cross-read. The access checker recognized only the earlier Syrtis
reproduction identity. It missed the models on the verified sim-114
mount. After adding the exact identity we rechecked both preserved
writer files and the first two reads before finishing that case.
We checked the expanded receipts against the earlier summaries
with only the new fields removed.

## Repeat

Use the T552 installations. Give each case its own empty output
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

The two providers use one headless reader implementation, explicit
mounts and locally generated maps. These games contain no human
orders. Ordinary service delivery, public peer negotiation and
cross-client replay through FAF remain open.
