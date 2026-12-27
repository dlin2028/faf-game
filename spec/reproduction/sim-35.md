# Rebuild and test the sim-35 ship

**Sim-35 restored 54 of the 1,130 differing live updates** on the
[four short recordings](../reference/fixtures/T114/findings.md).
All four ship objects now agree on the first divergent beat, 5.
Three other objects still differ there on final1. Only final4
matches the reference throughout the measured live history.

## Build

Use the [front pair](../changes/2026-12-27-paired-provider.md)
and [corrected rear assembly C](../changes/2026-12-27-aft-aim.md).
The earlier private experiment A halved the damage in combat.
The public selector always builds C. Leave the default at sim-32.

```powershell
.\build.ps1 -Edition sim-35 -LocalLauncher -Output 'out\Paired Play'
.\build.ps1 -Edition sim-35 -LocalLauncher -Output 'out\Paired Play' -Verify
```

For the benchmark omit `-LocalLauncher` and use a separate fresh
destination. Use the same options on verification. The local profile
changes only the two Play files. The launcher identities are
`ee3f7457bcdd92ab793788164108252d8d37a944ee02da3f6c6cd277ddc545fa`
for local play and
`d5fc965dd6404462744c21caef44f966769a6e1294da3b1427eca87174d20f65`
for the historical launcher.

To rebuild from the specification, follow the [sim-34 procedure](sim-34.md)
with the [sim-35 change set](../forms/sim-35/changes.jsonl) in its own
relative directory instead of sim-34. Keep the other 36 files and
use `--edition sim-35` throughout. For the independent installation
retain all seven sim-34 assessor files and add
[sim-35-changes.tsv](sim-35-changes.tsv). The only replacement
is the level-zero XES0307 model. Check all
[identities](../changes/2026-12-27-aft-aim.md#implement-c-as-the-first-public-sim-35-build).

Two isolated assemblies produced the same 6,295 files, 2,667,240,325
bytes. Every file matched the production tree byte for byte. The
separate installer added all 191 pinned runtime inputs, checked
6,486 files and rejected the installation under sim-34 at the ship.
Production verifies 6,500 files including launcher resources. The
[geometry tests](../../tests/beam-controls.test.mjs) check both
encoders, both broadsides and all four T83 placements. The three
design sites matched 31 of 36 whole poses. West matched 2 of 12.
The largest errors were 1/65536 world unit and 2⁻³⁵ per rotation
component. Those misses remain.

## Ordinary scfa-re replay test

Use [T114](../reference/fixtures/T114/method.md) with its ordinary
reader, [four unchanged inputs](../reference/fixtures/T114/inputs.tsv)
and comparisons R and F. The [two earlier editions](../reference/fixtures/T114/comparison.tsv)
matched F live. With sim-34, substitute only the new generated
ship in a first root mount, verifying the actual read. Test final1
unchanged, changed twice and unchanged again. Repeat the changed
case on final2, final3 and final4. Then remove that mount and run the
full production build on 1, 1, 2, 4, 3, 3, 4, 2 with fresh profiles.
Recheck the installation and source identities around every pass.
Separate beats 0–60, the shared later history and extra views.

| Field | Live differences before | Live differences after | Later differences after | Extra views in the two full runs | Exit |
| --- | ---: | ---: | ---: | --- | ---: |
| final1 | 971 | 917 | 209 | 1, 0 | 1 |
| final2 | 56 | 56 | 11 | 1, 0 | 1 |
| final3 | 103 | 103 | 2 | 0, 2 | 0 |
| final4 | 0 | 0 | 0 | 0, 0 | 0 |

Each set covers 60,092 live entries. The new mesh was read once
on final1 and never on the others. The [four disabled objects](../reference/fixtures/T76/identity-objects.tsv)
now match at beats 5–12. The front pair also matches at 50–60
and for 22 later updates. The other 170 affected live entries
changed but still differ. No previously matching live update was
lost. Restoring the sim-34 ship removed the improvement. Both full
runs matched the changed trial on the common history. The extra
views repeated the last payload, so the complete files differ.

The first remaining final1 entry is `e 50000005` on UEL0401.
States and views first differ at 5 on all three failed fields.
All three computed checks disagree at 50. Only final1 and final2
receive the corresponding stored report. Final3's successful exit
cannot qualify that comparison. There are no army outcomes in
these single-army controls.

## Live firing

Use the [water exercise](../changes/2026-12-27-paired-provider.md#verify-the-implementation)
with a UES0302 at range 20. Both weapons allow water from 0 to 80.
Repeat on sim-34, A, the two [yaw alternatives](../changes/2026-12-27-aft-aim.md)
and installed sim-35. B and C use one isolated ship each over A.
Read the active target, heading and pitch, four named points, beam
owners, enabled state, position and forward axis each tick from 8
through 218. Attribute hit callbacks by source and measure enemy health.

A pointed the rear beams away on all 44 active samples. B reversed
the elevation on all 44. Each produced 44 hits and 4,620 damage.
C and installed sim-35 restored sim-34's 88 hits, 9,240 damage and
target health of 41,760. Both acquired at 32. Each beam was active
at 131–141 and 198–208. Both pairs remained separate. All 844 beam
locations agreed with the four named points. Every active forward
axis had a dot product above 0.999 with the direction to the target.
The eight existing warnings persisted, including a missing
`Projectile01` during firing.

The installed reader and C agreed on all 221 live states and views,
five checks, 2,759 ordered entries, 5,334 registrations and 2,619
scenario observations. The installed reader emitted 31 fewer
post-cap entries. Nine shared entries differed at 232–234. This
capped local test establishes neither full replay equality nor
interoperation with a stock peer.
