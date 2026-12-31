# T559–T566 · Paid missiles, power plants and wreckage

These 12 local Actor Lab setups each have an ordinary and a probe
recording. Use pinned sim-114 as the baseline. Each intervention
changes only the listed inputs for the indicated recordings. Keep
the exact generated scripts, orders, seed and reference recording
fixed within a comparison. All 24 baseline recordings agree on
34,804 states, 718 computed and stored checks and 220,242 ordered
simulation entries through their caps. Of 196,758 script markers,
15,065 differ. All are attachment readings on probes. No ordinary
state or match outcome difference was established.

| Plans | Recordings | Limit | First difference | Unequal markers on sim-114 |
| --- | ---: | ---: | --- | ---: |
| [Strategic production](../../../changes/2026-12-31-strategic-production.md) and [faction and restart cases](../../../changes/2026-12-31-silo-factions.md) | 12 | 1,050 or 3,450 | XSB2401 slider, tick 5 | 8,392 |
| [Generation](../../../changes/2026-12-31-power-production.md) | 10 | 250 | UAB1201 rotator, tick 5 in the Aeon pair | 5,880 |
| [Destruction](../../../changes/2026-12-31-power-wrecks.md) | 2 | 240 | URB1201 slot 1, tick 5 | 793 |

## Paid missiles

Use [T559](../T559/receipts.tsv) and [T561](../T561/receipts.tsv).
All four factions built and intercepted a strategic missile. Both
XSB2401 scenarios also exercised a launch, including the interrupted
production case. Check [all extra launches](../T561/launch.tsv)
against the actual projectile, target and motion. The observer
checks the complete order sequence across owners. The [earlier
pilot](../T559/pilot-native.tsv) lacked the report at 3,450 on
one probe. None of the 24 integrated recordings has that gap.

In both affected cases slot 4 first differs on X at CreateSlider.
Slots 1–3 follow at direct polls. The [isolated model](files.tsv)
corrects all 4,195 experimental and 4,197 restart differences.
The [six repeats](trials.tsv) include the unaffected interception
control. Check [T560](../../../changes/2026-12-31-silo-production-controls.md)
and [per-slot attribution](first.tsv) before changing the frame.

## Generation and transfer

Keep [T562 grid](../T562/native.tsv) and [Cybran light](../T562/lights-native.tsv)
receipts separate. In the latter distinguish selecting by name from
polling an indexed light. Use the corrected Cybran pair once.
The [first intervention](../../../changes/2026-12-31-power-controls.md)
corrected 4,172 readings at 17 requested controls. The seven remaining
points never received a named creation request in these games.
[T564 wreckage](../T564/transfers.tsv) supplies the follow-up
measurements. Restoring those numeric controls eliminated the other
1,708 readings. See the [files](../T563/files.tsv), [first differences](../T563/first.tsv)
and [runs](../T563/trials.tsv).

Keep the owner, destination and return values distinct during
[transfer](../../../changes/2026-12-31-power-transfer.md). The four
owner frame sets reduced the 793 unequal readings to 118. Two
measured death controls left 40 differences on the props. The
first was the forward Y component at tick 59. Restoring the
separate prop basis eliminated all 40. Compare [files](../T566/files.tsv),
[stage totals](../T566/stages.tsv) and [first differences](../T566/first.tsv).
Signed local WXYZ and reconstructed WXYZ are separate from sampled
world XYZ and forward. The probes observed three prop emitter calls.
These samples do not establish the behavior of every wreck or effect.

## Reproduce the plans

From the project root use a fresh output location for each plan.

```powershell
foreach ($family in 'strategic','strategicExtended','generation','wreck') {
    node tools/differential/main.mjs plan --family $family --out (Join-Path $Plans $family)
    if ($LASTEXITCODE) { throw "plan failed for $family" }
}
node --test tests/differential-silo-production.test.mjs tests/differential-power-wrecks.test.mjs tests/differential-production-ledgers.test.mjs
```

Use the [paired test procedure](../../../../tools/differential/README.md).
For the stored T562 split, select the two cases with prefix urb for
the lighting run and the other eight for the grid. Keep all reference
captures private. The trials record each native identity, observation
digest, active intervention and stream count. The three baseline
groups have 163 differing view rows and 2,119 entry rows after their
caps. No baseline case passes strict shutdown comparison. The
installed edition needs its own unmodified reruns.
