# Sim-44 · Torpedo and strategic defense

The armed UEB4302 survives a strike that destroyed it in sim-43.
Seven previously divergent recordings now agree. The empty-defense
control still matches. The [four opening replays](#ordinary-replay-test)
retain 217 differences. This private candidate has no lobby qualification.

## Install

```powershell
.\build.ps1 -Edition sim-44 -LocalLauncher -Output 'out\Screen Play'
.\build.ps1 -Edition sim-44 -LocalLauncher -Output 'out\Screen Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-44 'out/Screen Play/content' --exclude-root field --exclude-root maps
```

Start in a fresh folder and run `Maps.cmd` there for private games.
Keep earlier editions for their recordings. The default remains sim-32.
The [independent procedure](editions.md) accepts the same edition.
Two isolated runs produced identical files. Both matched the ordinary
build on all 6,296 generated files (2,667,622,257 bytes).
The independent installation adds [191 dependencies](../reference/runtime-inputs.tsv).
Its verifier accepted the result before and after the sim-43 verifier
rejected the first altered model, UEB4302.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `b2864abfd5d1d575048984c5c26b3d83ff0f192aa2c018e36c965ea4c9bb76e7` |
| Local | `1ecc5e09070c42a782d5a1d4742a69098de6484b1840f34238bcb1edf855dd91` |
| Native | `74ff2b1d27fcaafe4c0056cddaac4ae40f2a8eafb98e85085a37532ed11dbc76` |
| Independent | `e0cd036d220d65eec8476b1171c09e5db2e8c734e5206fbf9140570c53bf4587` |

## What changed

Only [four level-zero models](sim-44-changes.tsv) differ from
[sim-43](sim-43.md). Apply the [direct mount rules](../changes/2026-12-28-torpedo-defense.md)
and the [deployed launcher rule](../changes/2026-12-28-strategic-defense.md).
Keep the same 267 actions, 1,436 models, visual parts, map set and
mounted FAF files. The [slot comparison](../inventory/attachments.md)
now has 70 missing selectors known to exist and 20 verified reference
absences. The installer ships no recordings or test scripts.

* XES0102 now launches from the bow and fires both defensive outlets.
  XAS0204 uses two launch points that alternate and two separate
  interceptors. XRS0204 cycles three torpedo ports twice before
  starting another salvo. Its defensive pair fires together.
* A first XRS0204 build put the second charge at the right position
  with the wrong orientation. Only the two affected objects differed
  from beats 38 through 56. Correcting the Y component from −0.5−2⁻²⁴
  to −0.5+2⁻²⁴ recovered those states and check 50.
* The armed UEB4302 previously acquired its target at 182 but could
  not resolve its muzzle. It now launches at 182, intercepts by 196
  and keeps all 3,800 HP. With no ammunition the same strike destroys
  the site in both builds. This check covers a completed installation
  after opening. It does not measure the initial unevaluated point.

## Defense replays

Use the [recording and input hashes](sim-44-recordings.tsv), the
[T113 field](../reference/fixtures/T113/inputs.tsv) from trial 40 and
the two setup rules above. The first three pairs below use a held
target followed by an active XES0102. Both reference reads, observer
and ordinary release playbacks agreed through each inclusive cap.
Check engine version, roster, seed, recording identity, 5,334 registry
assignments and physical reads before comparing live streams.

| Trials | Actor | Sim-43 first difference | Sim-44 matches |
| --- | --- | ---: | ---: |
| skiff, net | XES0102 | 10 | 2/2 |
| dart, veil | XAS0204 | 10 | 2/2 |
| spread, flare | XRS0204 | 10 | 2/2 |
| guard | UEB4302 armed | 182 | 1/1 |
| empty | UEB4302 unarmed | None | 1/1 |

All 2,538 states and views, 58 scheduled checks and 34,240 ordered
entries matched. Sim-43 differed on 1,645 states, 34 checks and
16,379 distinct beat, lane and object combinations. Count a changed
value once, including when both versions contain the object.
Post-cap deliveries vary and are excluded. These are bounded combat
trials. They do not establish full match outcomes or replay exchange.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. The same 60,092 live entries agree with
the preceding candidate on each pass. The first playback delivered
nine extra packets after the comparison window. The earliest
difference from the original reference stays at beat 12.

| Field | Modified models read | Differing live entries | First beat |
| --- | --- | ---: | ---: |
| final1 | UEB4302, XES0102 | 80 of 15,530 | 14 |
| final2 | XAS0204 | 42 of 15,036 | 13 |
| final3 | XRS0204 | 95 of 17,102 | 12 |
| final4 | None | 0 of 12,424 | — |

The remaining differences follow the UEL0301 engineering pods and
the moving beam endpoints on UAL0401, URL0001 and URL0402. Preserve
the earlier [opponent results](sim-42.md#longer-runs-and-regressions)
as historical measurements. This comparison does not retest AI,
original fields or live mixed peers.
