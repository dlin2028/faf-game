# Sim-45 · Sustained fire and interception

Twelve more [combat recordings](#combat-recordings) agree with the
FAF 3840 reference. The [four opening replays](#ordinary-replay-test)
still differ on 217 entries. Use this build for private games.

## Install

```powershell
.\build.ps1 -Edition sim-45 -LocalLauncher -Output 'out\Salvo Play'
.\build.ps1 -Edition sim-45 -LocalLauncher -Output 'out\Salvo Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-45 'out/Salvo Play/content' --exclude-root field --exclude-root maps
```

Start in a fresh folder and run `Maps.cmd` there for private games.
Keep earlier editions for their recordings. The default remains sim-32.
The [independent procedure](editions.md) accepts the same edition.
Two isolated runs produced identical files. Both matched the ordinary
build on all 6,298 generated files (2,667,628,045 bytes).
The independent installation adds [191 dependencies](../reference/runtime-inputs.tsv).
Its verifier accepted the result before and after the sim-44 verifier
rejected the first altered model, UAB4302.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `453f0774a61744a4d2eec684a7d2b19e74ba2d57253f341678ccb12362666bd6` |
| Local | `6bf87b3bb417a0179dc1ee8ab0f14d406980b35c8d50854d7f56804544378d2a` |
| Native | `fca2c80c45c8b016ad8570090d203479b239afb43d37ee90b12d536bd84c9ae7` |
| Independent | `576ea930ce367e68ee9edfe8cfe367db04123788b660971820c9617e68a16db2` |

## Firing and targeting

Apply the [ten level-zero replacements and two additions](sim-45-changes.tsv)
after [sim-44](sim-44.md). The new actions come from the
[two positive reads](../reference/fixtures/T137/access.tsv). The
independent recipes produce 1,436 models and 269 actions. Keep
the existing maps, pictures, effects and mounted FAF files.
The [case-sensitive comparison](../inventory/attachments.md) now
finds 55 missing selectors known to exist, down from 70. All 20
verified reference absences remain absent.

* Use the [deployed sites](../changes/2026-12-28-interceptor-sites.md).
  UAB4302 keeps its animated door on a spare bracket. XSB4302 uses
  two steps to preserve the launch position. Each armed site now
  intercepts the strike after acquiring it at 182. Each unarmed
  control still falls. Launching during opening remains unverified.
* Follow the [active mount rules](../changes/2026-12-28-active-mounts.md).
  Keep the side guns separate from center recoil. Leave the choice
  and ordering of barrels to the engine and FAF packages. XEL0306
  opens before charging and holds its pitch while reloading. Its
  first three launches move from 20, 30, 40 to 35, 45, 55.
* Correcting only the shooters left three failures. Substituting
  the old UEB1301 target in the reference reproduced them. Restoring
  four distinct aim points fixed flank and dart. Cannon still
  diverged at 125. The missing `Exhaust` effect interrupted reload.
  Restoring that point under the barrel lets the weapon fire all
  three bursts without moving the aiming or launch points.

## Combat recordings

Use the [recording and script hashes](sim-45-recordings.tsv) with
[T113](../reference/fixtures/T113/inputs.tsv) trial 40 and the setups
above. Confirm version, seed, roster, 5,334 registry assignments,
recording identity and physical reads. Play through each inclusive
cap with and without sampling. Compare the state, view, scheduled
check and ordered entry streams against the two reference runs.
Count a differing entry once per beat, lane and object. Exclude
post-cap deliveries. See [the preceding suite](sim-44.md#defense-replays)
for the eight additional regression cases. Trial labels are local
to each suite.

| Sim-45 trials | Unit | First difference on sim-44 | Matching on sim-45 |
| --- | --- | --- | ---: |
| iris, needle, bow | UAB4302, URB4302, XSB4302 | 182 | 3/3 |
| irisoff, needleoff, bowoff | Same sites without ammunition | None | 3/3 |
| guard, slew | UAS0302 | 119, 18 | 2/2 |
| veil, sweep | XAS0306 | 10, 29 | 2/2 |
| flank, dive | XSL0303 | 10, 10 | 2/2 |
| dart | XEL0306 | 9 | 1/1 |
| cannon | XEB2306 | 29 | 1/1 |
| flak | URB2104 | 12 | 1/1 |

The new 15 cases match on all 6,625 states and views, 146 checks
and 73,166 live entries. Sim-44 matched three cases and differed
on 3,834 states, 80 checks and 26,655 entries. The eight earlier
cases still match, including all 34,240 live entries.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes agree with the preceding
candidate through the entire live window. Playbacks two and three
delivered three and one additional post-cap packets respectively.
The new actions were not read. The remaining differences follow
the UEL0301 engineering pods and the moving beam endpoints on
UAL0401, URL0001 and URL0402.

| Field | Modified models read | Differing entries | First beat |
| --- | --- | ---: | ---: |
| final1 | UEB1301, XEB2306, XEL0306 | 80 of 15,530 | 14 |
| final2 | UAB4302, UAS0302, XAS0306 | 42 of 15,036 | 13 |
| final3 | URB2104, URB4302 | 95 of 17,102 | 12 |
| final4 | XSB4302, XSL0303 | 0 of 12,424 | — |

## Earlier local exchange

In a separate [T112](../reference/fixtures/T112/method.md) check on
sim-44, the first Arsenic Ford writer failed the old end-beat
expectation of 3,907. A repeat used its observed 6,131 end beat,
state and check identities and warning counts. Fresh ordinary and
relocated independent installations agreed on 6,132 states and
123 scheduled checks. Each read both recordings through two more
states. All four playbacks recorded defeat for army 2 at 6,049
and victory for army 1 at 6,101. All six processes reported
20 AI fault warnings each. This checks repeatability across the
two installations. It leaves the warnings, original client interoperation
and public lobby use unresolved. Preserve the [earlier AI findings](sim-42.md#longer-runs-and-regressions)
under their tested editions.
