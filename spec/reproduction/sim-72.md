# Sim-72 · Moving attachments

All four short recordings and all 229 AI and settings recordings
match through their reference windows. The two longer games
diverge later and still finish early. Use this edition for private
tests.

## Install

```powershell
.\build.ps1 -Edition sim-72 -LocalLauncher -Output 'out\Motion Lab'
.\build.ps1 -Edition sim-72 -LocalLauncher -Output 'out\Motion Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-72 'out/Motion Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [four changes](sim-72-changes.tsv)
after [sim-71](sim-71.md). Replace only the four walks.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,225,537 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-71 checker rejected
the new UAL0401 walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `6449b95a6913043ed918035509e8015169ef5b85222f2d3705e1d744d52f02a9` |
| Local | `defb6255b36aa80832e5eafc7d0e4a4a28a73f347703806b3840e3d126b5f845` |
| Native | `d7401eb9df1005da2915c1dbab0799c5779e60e5528b86b885eb8ee223e4d8e5` |
| Independent | `4df11e4bdf19e7b27a0688252d88302fe525c7e78a1dee097522c7f6db81cc0c` |

## Four moving paths

Use [V2](../v2/README.md) and the [walk records](../changes/2026-12-28-moving-attachments.md).
The four models already had the right parent-local rest frames.
During motion the earlier approximation put a beam or a pod at
a different location. The generator now applies the screened
contributions along each affected path before solving the
independent support motion. The engine interpolates the poses,
including fractional and reverse travel, and applies aim.

[Live measurements](../v2/evidence.md) confirm all 676 parent and
endpoint positions and directions. Before aim, URL0402 misses all
52 positions, even when stationary. A small targetless pitch on
slot 10 explains the residual on 35. No extra rotation belongs in
the walk. The [tests](../../tests/moving-attachments.test.mjs)
check the two writers, preserved models and bindings, endpoints,
controller arithmetic and malformed inputs.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. Require the installed
package, the ordinary reference recordings, the corresponding
test fields and the expected successful reads on both visits.

| Recording | Changed walks read | Sim-71 first difference | Sim-71 unequal entries | Sim-72 matched entries |
| --- | --- | ---: | ---: | ---: |
| final1 | UEL0301 | 14 | 80 | 15,530 |
| final2 | UAL0401 | 13 | 42 | 15,036 |
| final3 | URL0001, URL0402 | 12 | 95 | 17,102 |
| final4 | None | None | 0 | 12,424 |

Both passes match all 60,092 ordered entries, 244 states, 244
views, eight scheduled checks and all 5,334 registration rows per
launch through beat 60. This removes the 217 remaining differences
from sim-71 and all [1,130 initial differences](../reference/fixtures/T114/findings.md).
All common shutdown rows agree. Visits 3, 4 and 6 have one extra
packet each repeating the frozen final view and entries. No
expected live samples are missing.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures. All eleven
aiming and hold-fire controls match. The two light-walker controls
also match. [Shoal](sim-71.md#waterline) retains all nine checks.

The combat set retains 65 full matches in 94 recordings. Two
remaining failures improve. Each test covers 221 states and five
checks.

| Recording | First difference before and after | Differing states before and after | Missed checks before and after |
| --- | --- | --- | --- |
| [Carbon](sim-52.md#approach-recordings) | 10 to 118 | 127 to 19 | 2 to 0 |
| [Spiderwalk](sim-53.md#attacks-and-destruction) | 10 to 56 | 199 to 153 | 4 to 3 |

Carbon still has a changed beam and two unequal projectile
histories. Spiderwalk's beam matches. Its 34 projectile
histories still differ. The rest of the combat comparisons
retain their earlier scores.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Six runs
read the URL0001 walk. The previous failure in
`matrix-ai-techcheat` recovered 152 states starting at 399 and
four checks starting at 400. Score through beat 550.

T03 and T07 both read only the URL0001 walk among the four changes.
The first divergent state moved from 62 to 1,378 and 1,108
respectively. Both retained all 5,334 registrations. Neither
match reaches the reference terminal state.

| Recording | First unequal check | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 1,400 | 5,546 | 4,054 | 5,270 | 82 | 106 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 1,150 | 6,166 | 4,633 | 262 | 92 | 5 |

Compared with sim-71, T03 ended 2,372 states earlier. T07 delivered
2,080 more states. The table counts shared differences separately
from missing rows. The T03 reader reported 83 mismatches. Only 82
unequal check rows were delivered. The first divergent entry in
each game is a shot from a UEL0101 scout.

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
