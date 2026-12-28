# Sim-46 · Walking attachments

Four [walks](../changes/2026-12-28-walk-supports.md) bring the
engineering pod and three beam origins closer to their measured
positions. All 173 positions sampled during movement still differ.
The [four short replays](#ordinary-replay-test) retain 217 differing
entries. Use this build for private games.

## Install

```powershell
.\build.ps1 -Edition sim-46 -LocalLauncher -Output 'out\Stride Play'
.\build.ps1 -Edition sim-46 -LocalLauncher -Output 'out\Stride Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-46 'out/Stride Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Run `Maps.cmd` there to set up a game.
Keep each previous installation for its own recordings.
The default remains sim-32.

Apply [four action replacements](sim-46-changes.tsv) to
[sim-45](sim-45.md). Keep the meshes and other 265 actions.
The two [independent builds](editions.md) matched one another
and the ordinary build on all 6,298 files (2,667,643,373 bytes).
The independent installation adds [191 runtime inputs](../reference/runtime-inputs.tsv).
The sim-46 verifier accepted it both before and after the sim-45
verifier rejected the changed UAL0401 walk.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `c90b4d8ca3491e3b2da8d6d352ec0982e4e7e7d1f2ba09239b71ab8011c25c22` |
| Local | `f1f6e26b2444dbbbd3c0413a5b99719531f32513e22a747cae4fff908352ab9d` |
| Native | `ccdf1770618ef60ab84d9be33acf0742911025a691adb89cb4d83f2a1bc9f556` |
| Independent | `01addc4335eb3a19f8b60ce3ba15ad41b5586feebb731688afc7858ac63accf5` |

## Positions during movement

Use the [T06 procedure and controls](../changes/2026-12-28-walk-supports.md).
Compare the same actor, point and script tick on both runs.
Compute the Euclidean distance between world positions. RMS is the
square root of the mean squared distance while walking. Peak is
the maximum distance. Both use world units.

| Actor and slot | Walking samples | RMS sim-45 | RMS sim-46 | Peak sim-45 | Peak sim-46 |
| --- | ---: | ---: | ---: | ---: | ---: |
| UAL0401 head 5 | 41 | 3.909487 | 0.121114 | 4.047093 | 0.166428 |
| URL0001 turret 7 | 46 | 0.432086 | 0.055341 | 0.453576 | 0.102314 |
| UEL0301 pod 19 | 39 | 0.434014 | 0.099177 | 0.487812 | 0.132547 |
| URL0402 muzzle 35 | 47 | 0.061499 | 0.031742 | 0.095627 | 0.062009 |

On both builds, all 208 body and animator readings and all 35 inactive
positions matched. The observer left the state and scheduled check
streams unchanged. The UAL0401 walk now uses its revised torso origin.
The URL0001 turret already sat directly under the torso. Its walking
stance now changes there. On UEL0301 the torso turns independently
above a level root, preserving the stopped child orientation.
On URL0402 the root and first turret support carry the muzzle.
Its walk was still active when observation stopped.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) with the ordinary
provider in order 1, 1, 2, 4, 3, 3, 4, 2. An initial attempt stopped
on the seventh playback with an incomplete view stream. Discard that
attempt. Both complete passes produced the counts below. The last
playback also supplied one repeated view after the cap.

| Field | Replaced actions read | Differing entries | Differing states | First beat |
| --- | --- | ---: | ---: | ---: |
| final1 | UEL0301 | 80 of 15,530 | 40 | 14 |
| final2 | UAL0401 | 42 of 15,036 | 42 | 13 |
| final3 | URL0001, URL0402 | 95 of 17,102 | 49 | 12 |
| final4 | None | 0 of 12,424 | 0 | — |

All 59,875 previously matching entries still agree. Each of the
first three fields misses the check at beat 50. Only final4
matches throughout. Small changes in measured positions still
change the corresponding simulation entries.

## Combat and longer runs

All [23 combat cases](sim-45.md#combat-recordings) agree on
9,163 states and views, 204 scheduled checks and 107,406 live entries.
The 11 aiming and hold-fire controls also match.

* On [T07](../reference/fixtures/T07/samples.tsv), the independent
  Relay Plain run still first differs at 62. The reader delivered
  6,445 states. Within the 6,428 reference states, 6,348 differ.
  Beats 1,319 through 1,336 agree again. All 127 checks from beat 100
  differ. The reader did not confirm a natural finish.
* On [T03](../reference/fixtures/T03/samples.tsv), supply SCMP_012
  privately. The reader delivered 8,698 states, up from 6,450 on
  sim-45. Of 10,816 reference states, 8,636 differ from beat 62 and
  2,118 are missing. Of 217 checks, 172 differ and 43 are missing.
* The [T04 matrix](../reference/fixtures/T04/runs.tsv) uses the two
  identified original maps privately. Of 229 recordings, 228 agree
  through their caps. Only `matrix-ai-techcheat` differs, on
  152 states from 399 through 550 and four checks from 400. Both
  streams covered all 18,113 states and 578 scheduled checks.

In a separate diagnostic, compare the faction 3 seat through beat
180 on T03 and T07 and 550 on T04 techcheat. Each view has the same
entry identities as its reference. Only the primary beam and two
construction helpers differ. The helpers first differ at 104, 107
and 453 respectively. On the two longer recordings the diagnostic
uses a prefix. The retained states and checks agree with each full
playback over that interval. The [short and long delays](../reference/fixtures/T84/rg-findings.md)
separate the moving origin from the stationary construction case.

## Earlier full game

The eight-seat Outer Beacon run on sim-43 with seed 4165 finished at
beat 76,711. Team 2 won. Its reader matched all 76,712 live states
and 1,535 checks, delivered two extra states and reported all eight
outcomes. Each process logged an AI fault and additional warnings.
This measures local replay agreement on the generated A29 field.
It leaves compatibility with original maps and ordinary lobby peers open.
