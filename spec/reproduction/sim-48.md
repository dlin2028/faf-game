# Sim-48 · Support commanders

All four unenhanced support commanders now match their close
attack recordings. The four approaches regain agreement by
beat 129. The [ordinary replays](#ordinary-replay-test) retain
217 differing entries. Use this edition for private games.

## Install

```powershell
.\build.ps1 -Edition sim-48 -LocalLauncher -Output 'out\Support Play'
.\build.ps1 -Edition sim-48 -LocalLauncher -Output 'out\Support Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-48 'out/Support Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` there. Keep prior
installations for their own recordings. The default is sim-32.

Apply [twelve replacements](sim-48-changes.tsv) after [sim-47](sim-47.md).
Four LOD0 models carry the [support commander controls](../changes/2026-12-28-support-commanders.md)
and four independent walks drive them. Four [falls](../changes/2026-12-28-walker-origins.md)
now start at the same root as the corresponding UEL0106 and URL0106
models. The change adds 9,428 bytes. No clip changes duration or
sample count.

The [two independent builds](editions.md) matched the ordinary build
on all 6,298 files (2,667,661,941 bytes). The independent installation
adds [191 runtime inputs](../reference/runtime-inputs.tsv).
The sim-48 checker accepted that installation before and after
the sim-47 checker rejected its UAL0301 walk.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `8e3edc2cc371d973238c2beec957aca3b20f37643685c2e1f6f9a8c31bcac4de` |
| Local | `72f846d61f44295d8d20f9268f5fe76749731ebbd66bd04ae2d471cb6064dbf5` |
| Native | `5c3bfed860c980184aefdcc600878f3f1f6e9c0db01e399e8e07928f949c0518` |
| Independent | `f8659a9f250e6dab47cc6c79a6b4c99ae2702e85cf6915d59ef1c35517f8c2e0` |

## Support commander recordings

Use the [same attack orders and field](../changes/2026-12-28-support-commanders.md#scope-and-test)
for the [eight command recordings](sim-48-recordings.tsv). Count
beats 0 through 220, including the initial state. Exclude any
variable tail. Compare each state, army view, scheduled check
and ordered live entry. Key the last comparison by beat, lane and
actor to separate changed digests, missing entries and extras.

| Eight recordings | sim-47 | sim-48 |
| --- | ---: | ---: |
| Exact | 0 | 4 |
| Differing states of 1,768 | 911 | 81 |
| Differing views of 1,768 | 911 | 81 |
| Missed checks of 40 | 13 | 1 |
| Matching reference entries of 19,823 | 18,015 | 19,731 |
| Different digest for the same key | 1,396 | 92 |
| Missing keys | 412 | 0 |
| Extra keys | 191 | 0 |

All 18,015 previous matches still agree. The 1,716 gains include 703
entries in the UEL0301 close attack alone. The 92 remaining
differences concern projectiles on the approaches. Each attacker
read its new walk on approach. No attacker reported moving when
the observer saw a projectile appear. The cases cover an approach
followed by firing. They leave firing in motion unverified.

| Approach | First and last differing beat | States | Entries | Missed check |
| --- | --- | ---: | ---: | --- |
| UAL0301 | 83–103 | 21 | 28 | 100 |
| UEL0301 | 105–123 | 19 | 19 | — |
| URL0301 | 105–127 | 23 | 27 | — |
| XSL0301 | 110–128 | 18 | 18 | — |

The arms have separate pivots for yaw, elevation and recoil.
Each barrel ends at its own outlet. UEL0301 keeps its previous root, torso and pod branch.
The steps use the measured contact heights and independent leg
motion. The generated soles and shins clear the ground
at the keys on a level surface. No source keys or per-beat pose
data enter the walks. These checks leave terrain planting, upgrades,
interpolated poses and visible transitions open.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes retain 59,875 of 60,092
matching entries. The first three cases differ on 80, 42 and 95
entries starting at beats 14, 13 and 12. Each misses the check
at 50. Only final4 matches throughout. Extra rows after the cap
do not enter these counts.

All [23 earlier combat recordings](sim-45.md#combat-recordings)
still agree on 9,163 states and views, 204 checks and 107,406
live entries. All eleven aiming and hold-fire controls match.
The [eleven walking weapon cases](sim-47.md#projectile-recordings)
retain six exact matches, 219 differing states and three missed
checks. URL0107 still fires one beat late on approach.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matches 228 of
229 recordings. Only `matrix-ai-techcheat` differs, on 152 states
from beat 399 and four checks from beat 400. None of the settings
cases read any of the twelve replacements.

The two longer games each read three revised falls. Both first
differ at beat 62 and check 100. Both still end early, at the
same point as sim-47. T07 reached the cap on sim-46.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 9,178 | 9,116 | 1,638 | 182 | 33 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,946 | 4,866 | 1,482 | 97 | 30 |

The two UAL0106 falls still start at zero. The UEL0106 and XSL0101
lower detail meshes retain earlier leg weights. These runs do
not establish a visible change or a match with a service peer.
