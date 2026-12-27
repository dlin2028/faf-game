# Rebuild sim-37 and check the fourth beam

**The installed build restored 11 more live updates.** Sim-37 keeps
the fourth XES0307 firing point steady when the ship coasts. The
[one-slot correction](../changes/2026-12-27-steady-tip.md) changes the
local X and Z of control 18. Both generators agree. Across the four
reference recordings the three ship changes since sim-34 restored
76 live entries and lost none.

## Install

```powershell
.\build.ps1 -Edition sim-37 -LocalLauncher -Output 'out\Steady Play'
.\build.ps1 -Edition sim-37 -LocalLauncher -Output 'out\Steady Play' -Verify
```

Choose a fresh directory. For a benchmark build omit `-LocalLauncher`
on both commands. For private adapter tests use `-NativeLauncher`
instead. Keep earlier installations for their own recordings.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `6bbf01dca21b47e9eb730b3423bd7d3ca3797f3d212666bddc0a5d141bd52c05` |
| Local | `2189ea272682bee184131064c77cb6ce24add60a02e87fec25025c55e0caae88` |
| Native | `1aba6a648ca1a2579af08304deb02e79b7365ece8e6138bcb4bcd681e6e78596` |

Follow the [sim-36 installation procedure](sim-36.md#install) with
`--edition sim-37`. In the 37-file brief substitute the
[sim-37 design table](../forms/sim-37/changes.jsonl) at its own
relative path. Keep all installer tables up through sim-36 and add
[sim-37-changes.tsv](sim-37-changes.tsv). Two isolated assemblies
produced the [predicted ledger](../changes/2026-12-27-steady-tip.md#acceptance).
Both matched all 6,295 generated production files byte for byte
(2,667,240,325 bytes). With the 191 declared dependencies the
independent installation verified 6,486 files and rejected the
sim-36 check on XES0307. Both Windows PowerShell and PowerShell 7
passed the native adapter launch plan tests.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md). Start with
the historical sim-34 build. Run final1 unchanged, twice with only
the new ship, then unchanged. Try the ship on final2, final4 and
final3. Use the historical sim-37 build with no substitution for
the full passes, in order 1, 1, 2, 4, 3, 3, 4, 2.

Both passes agreed with each other and the trial over the live
interval. Compare against R through beat 60. Count subsequent
differences and copies of the final view separately.

| Recording | Live entries | Different on sim-36 | Different on sim-37 | First unequal entity at 5 | Later differences on sim-37 | Extra views per pass |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| final1 | 15,530 | 906 | 895 | `50000005` | 187 | 1, 0 |
| final2 | 15,036 | 56 | 56 | `50000007` | 11 | 1, 1 |
| final3 | 17,102 | 103 | 103 | `5000000e` | 2 | 6, 0 |
| final4 | 12,424 | 0 | 0 | None | 0 | 0, 0 |

Only `e 50000004` changed against sim-36. Both passes restored
50–60 and 61–71. Seven other entries between 14 and 35 changed
and still differed. At the reserved west heading two more X values
differed by 2⁻¹⁹ world units. The two exact poses and maximum
errors held.

Of 60,092 live entries, 1,054 still differ. Only final4 matches
throughout. The other three first differ at beat 5 and disagree at
computed check 50. Only final1 and final2 had a stored report for
that check. The four files cannot establish winner agreement.

## Active fire

Repeat the [water test](sim-35.md#live-firing) twice with the trial
ship and once with the installed provider. The installation matched
the trial through 220 on all 221 states and views, 2,759 entries,
five checks and 2,619 events. Both pairs aimed at the target on all
44 enabled samples each. All three runs gave 88 hits, 9,240 damage
and eight warnings. The `Projectile01` lookup remains unresolved.
Against sim-36 only the fourth beam differed on three live entries
at 35–37. All five checks agreed.

The installed reader emitted 185 later entries. The first trial
emitted 180. Five keys occurred only on the installed side and
nine shared values differed. The live comparison excludes shutdown.
