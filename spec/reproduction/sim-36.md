# Rebuild and test the sim-36 crossbar

**One of four reference recordings still agrees throughout live play.**
The [shared support](../changes/2026-12-27-crossbar.md) fixed 11 more
updates of the first aft beam,
`e 50000003`. Across 60,092 live entries, 1,065 differ from R. No
earlier match was lost.

## Install

```powershell
.\build.ps1 -Edition sim-36 -LocalLauncher -Output 'out\Crossbar Play'
.\build.ps1 -Edition sim-36 -LocalLauncher -Output 'out\Crossbar Play' -Verify
```

Use a new destination. Omit `-LocalLauncher` on both commands for the
benchmark. Production verified 6,500 files under each launcher. The
historic launcher identity is `98a3b2b82907ffad850121b4d05e39531360a8433a77cabdcdf91e74faf47dd5`.
The local one is `ba390be3fbdf19cea58eb95fe89cd7d72669bb3957ab083221f9ed396173a486`.

Repeat the [sim-35 build](sim-35.md#build) with `--edition sim-36`.
Replace its change set in the 37-file brief with
[the sim-36 table](../forms/sim-36/changes.jsonl) at its own relative
path. Keep the previous installer tables and add
[sim-36-changes.tsv](sim-36-changes.tsv). Both isolated assemblies
reproduced all 6,295 generated files (2,667,240,325 bytes) byte for
byte against production. The separate install with 191 declared inputs
verified 6,486 files. The first attempt hit a Windows rename error.
A clean retry succeeded. Checking as sim-35 rejected the ship.
All [four predicted identities](../changes/2026-12-27-crossbar.md#reject-a-regression)
matched.

## Ordinary replay test

Use [T114](../reference/fixtures/T114/method.md) with the [same inputs](../reference/fixtures/T114/inputs.tsv).
First use sim-34 unchanged, with the ship as the sole replacement twice,
then unchanged again on final1. Check the substitution on final2, final4
and final3. Finally use the full sim-36 build without that mount in order
1, 1, 2, 4, 3, 3, 4, 2. An initial check compared against the older
sim-35 substitution and rejected it. The two passes below use the
sim-36 substitution as the control and compare directly with sim-35
and R.

| Field | Live vs R on sim-35 | Live vs R on sim-36 | Later vs R on sim-36 | Extra views, both passes | Exit |
| --- | ---: | ---: | ---: | --- | ---: |
| final1 | 917 | 906 | 198 | 0, 1 | 1 |
| final2 | 56 | 56 | 11 | 0, 1 | 1 |
| final3 | 103 | 103 | 2 | 0, 0 | 0 |
| final4 | 0 | 0 | 0 | 0, 3 | 0 |

Both passes restore beats 50–60 and 61–71 for `e 50000003`. In
motion, 34 more updates of that object and 35 of `e 50000004`
changed and still differed. All other common entries matched sim-35.
Extra views repeat the final payload. The first three recordings
still differ at beat 5 and at computed check 50. The third has no
stored report at 50. The first differing entry on final1 is still
`e 50000005` on UEL0401. No recording here determines a winner.

## Broadside test

Repeat the [sim-35 water exercise](sim-35.md#live-firing) on sim-35
with just the new ship twice and on the full sim-36 installation.
Across all three, the readers matched on the 221 live states, five
checks, 221 views, 2,759 entries and 5,334 registrations. The servers
and readers agreed on the live states, checks and 2,619 logged events.
Both pairs aimed toward the target in all 44 enabled samples per
pair. All three retained 88 hits, 9,240 damage and the eight existing
warnings, including the unresolved `Projectile01` request. Against
sim-35 only the two aft objects changed on 375 live entries. Four
of five computed checks changed. Keep the matching reader for each
recording.

Shutdown differed. Compared with the first substitution, the installed
reader returned 191 later entries against 198. Eight keys occurred only
on the installed side, 15 only on the first substitution and 15 shared
values differed on beats 232–236. This exercise establishes agreement
through the cap at 220.
