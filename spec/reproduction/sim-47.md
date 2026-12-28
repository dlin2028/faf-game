# Sim-47 · Weapons on walkers

Six more [FAF 3840 recordings](#projectile-recordings) agree
through their caps. Four moving attacks return to agreement by
beat 84. The fifth still fires one tick late. Use this edition
for private games. The [ordinary replay test](#ordinary-replay-test)
still has three divergent matches.

## Install

```powershell
.\build.ps1 -Edition sim-47 -LocalLauncher -Output 'out\Patrol Play'
.\build.ps1 -Edition sim-47 -LocalLauncher -Output 'out\Patrol Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-47 'out/Patrol Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Run `Maps.cmd` there. Keep prior installations
for their own recordings. The default edition remains sim-32.

Apply [15 replacements](sim-47-changes.tsv) after [sim-46](sim-46.md).
The six LOD0 models have nine firing points. Five walks carry the
weapons and four folds follow the new leg bindings. Keep the same
timing and slot counts. The [two independent builds](editions.md)
reproduced 6,298 files (2,667,652,513 bytes), 9,140 bytes more
than sim-46. Each file matched the ordinary build. The independent
installation adds [191 runtime inputs](../reference/runtime-inputs.tsv).
The sim-47 verifier accepted it before and after the sim-46
verifier rejected the changed UAL0106 fold.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `248a74ce155b70ba86b90a1507619acdb70d0151c4b2e94a58244d917d2c6b92` |
| Local | `5c521af9a0b83bbbd06f5748e48432d5f61dd9efec0682f0b4beb593f6b426a6` |
| Native | `7383fb72b2c8c974fce51961a62a211512370cd113c76741bc9ef12d653f0cd7` |
| Independent | `63a37e43252b785957fec8e943c5f66a50f7417e26b775b65ae10e7cd5cbe224` |

## Projectile recordings

Use the [same commands, ground and aircraft](../changes/2026-12-28-walking-weapons.md)
on both builds. The [recording table](sim-47-recordings.tsv)
identifies the command stream and script for each case. Include
beats 0 through 220, with five scheduled checks per recording.
Ignore the variable reader tail after the cap. Compare states,
checks, views and ordered entries independently. An exact case
must agree on all four. The shorter check stream alone would
pass two cases on sim-46 and ten on sim-47.

| Eleven recordings | sim-46 | sim-47 |
| --- | ---: | ---: |
| Exact | 0 | 6 |
| Different states of 2,431 | 1,788 | 219 |
| Different views of 2,431 | 1,788 | 219 |
| Failed checks of 55 | 31 | 3 |
| Matching reference entries of 29,304 | 24,160 | 28,688 |
| Changed digests under the same key | 3,000 | 458 |
| Missing keys | 2,144 | 158 |
| Extra keys | 1,810 | 153 |

Key each entry by beat, lane and actor. The counts above separate
missing reference entries from extra candidate entries. Recoveries
and losses compare only reference keys. Across the eleven cases,
4,578 previously differing reference entries match and 50 formerly
matching entries differ. All 50 losses occur in `pairwalk`.

The close shots from UEL0106, UAL0106, URL0106, URL0107 and
XSL0101 agree throughout. So does the XSL0104 air defense. The
five approaches differ while shooting. These are the first and
last different states within the cap. Gaps can occur in between.

| Attacker | First | Last | Different states | Failed checks |
| --- | ---: | ---: | ---: | ---: |
| UEL0106 | 65 | 80 | 16 | 0 |
| UAL0106 | 68 | 82 | 10 | 0 |
| URL0106 | 67 | 83 | 14 | 0 |
| URL0107 | 61 | 220 | 160 | 3 |
| XSL0101 | 57 | 75 | 19 | 0 |

On UEL0106 the aiming controller takes over both arms. A fixed
root lean keeps the gun ready at 65 even when the controller
excludes the shoulder tracks. On URL0107 both sides reacquire at
60, but only the reference is ready at 61. The independent walk
keeps the first shot at 62. The new close shot and the remaining
approach failure use the same model. The walks use aggregate
constraints and authored motion. They contain no original keys
or per-beat corrections.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes retained the [sim-46
results](sim-46.md#ordinary-replay-test). Of 60,092 live entries,
59,875 agree. The differences on final1, final2 and final3 are
80, 42 and 95, beginning at beats 14, 13 and 12. Each misses the
check at 50. Final4 agrees throughout. The extra diagnostic rows
after the live interval do not count.

All [23 earlier combat recordings](sim-45.md#combat-recordings)
agree on 9,163 states and views, 204 checks and 107,406 live
entries. The eleven aiming and hold-fire controls also match.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) again agrees
on 228 of 229 recordings using two original maps privately. Both
streams cover all 18,113 states and 578 checks. Only
`matrix-ai-techcheat` differs, on 152 states from beat 399
and four checks from beat 400. None of these 229 runs read the
replacements.

Both full-length attempts below read three changed models and
three walks. Both still diverge at beat 62 and end early.
Count missing states separately. The change in length on T07
is a regression from sim-46, which reached the reference cap
without a confirmed natural finish.

| Run | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 9,178 | 9,116 | 1,638 | 182 | 33 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,946 | 4,866 | 1,482 | 97 | 30 |

## Display limits

The [access screen](../reference/fixtures/T06/access.tsv)
records only existence checks for the UEL0106 and XSL0101 LOD1
models. They keep the earlier leg weights. The same screen only
checks for death actions, but T03 and T07 both read UEL0106
and URL0106 death actions. Those actions and the UAL0106 death
actions still start at zero despite the new root heights. Switching
detail levels or playing these actions could displace the feet
or body. A visible effect has not been verified.
