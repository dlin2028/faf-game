# Sim-49 · Heavy walkers

XRL0305 now matches its close, approaching and submerged attack
recordings. XSL0401 matches the close attack. The two other XSL0401
recordings still miss a check each. This build is for private games.

## Install

```powershell
.\build.ps1 -Edition sim-49 -LocalLauncher -Output 'out\Heavy Play'
.\build.ps1 -Edition sim-49 -LocalLauncher -Output 'out\Heavy Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-49 'out/Heavy Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` there. Keep prior
installations for their own recordings. The default is sim-32.

Apply [three replacements](sim-49-changes.tsv) after [sim-48](sim-48.md).
Both new LOD0 models carry [independent assemblies](../changes/2026-12-28-heavy-walkers.md).
XRL0305 binds to the walk already supplied by FAF 3840. XSL0401
uses a new independent walk. The update removes 4,908 bytes.
Of 1,045 checked model and selector pairs on generated meshes,
48 still lack an expected selector. All requested selectors
absent on the reference models remain absent here.

The [two independent builds](editions.md) matched the ordinary build
on all 6,298 files (2,667,657,033 bytes). The independent installation
adds [191 runtime inputs](../reference/runtime-inputs.tsv).
The sim-49 checker accepted it before and after the sim-48
checker rejected the XRL0305 model.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `4c78ec0a040c002defb1402e0d100ba6b4121b80d87a391ea6a13a49ef0bef21` |
| Local | `27e7b93c618fb65d69b052c52db6be8d8ca947d7938660138c2a17ef2fc8911b` |
| Native | `a15190f12669e9f4b83ca2b3623f37e3acae4ff3617fe53a0ac7ea4663cead33` |
| Independent | `53c02f7568385d392197d733ff11fda74835acd34ee79d2925b364e172f80a9e` |

## Heavy walker recordings

Play the [six recordings](sim-49-recordings.tsv) on the
[T113 field](../changes/2026-12-28-heavy-walkers.md#decision-and-test).
Compare ordered live entries, states, army views and scheduled
checks through beat 220. Count the initial state. Ignore extra
rows after the cap. Match entries by beat, lane and actor.

| Six recordings | sim-48 | sim-49 |
| --- | ---: | ---: |
| Exact | 0 | 4 |
| Differing states of 1,326 | 932 | 87 |
| Differing views of 1,326 | 932 | 87 |
| Missed checks of 30 | 18 | 2 |
| Matching reference entries of 15,426 | 11,640 | 14,891 |
| Different digest for the same key | 1,422 | 472 |
| Missing keys | 2,364 | 63 |
| Extra keys | 1,985 | 67 |

All 11,640 prior matches survive. The new model and walk recover
3,251 more. The submerged attack accounts for 741 gains and
the approach by XSL0401 for 965.

* XSL0401 still differs on 98 entries from beat 92 to 123 on
  approach. It matches again after that.
* Against aircraft it differs from beat 88 to 142. Of the reference
  entries, 374 change digest and 63 disappear. There are 67 extras.

Both miss check 100. Adjusting the independent shoulders and right
anti-air mount to better match whole-cycle averages left these
results unchanged. The aggregate measurements do not determine
firing positions at a given phase of the walk.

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

The [support commander cases](sim-48.md#support-commander-recordings)
retain four exact matches, 81 differing states and one missed check.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matches 228 of
229 recordings. Only `matrix-ai-techcheat` differs, on 152 states
from beat 399 and four checks from beat 400. None of the settings
cases read any of these three replacements.

Neither longer replay read the new files. Both first differ at
beat 62 and check 100. Both still end early, at the same point
as sim-48. T07 reached the cap on sim-46.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 9,178 | 9,116 | 1,638 | 182 | 33 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,946 | 4,866 | 1,482 | 97 | 30 |

These tests leave a moving XSL0401 firing solution, terrain
planting and service peer compatibility open.
