# L04 results for two local clients

Four pairs completed the [controlled orders](orders.md) on independently generated maps. Each pair used two local x64 clients and two separate headless replay reads at focus -1. The UDP game and discovery binds in these observations were loopback. Both clients in each pair exited with status 0. The assessor kept the native recordings and logs private.

| Capture | Package | Map | Seed | Host and guest Advances | Replay states | Result |
| --- | --- | --- | ---: | --- | --- | --- |
| [03](03.json) | sim-5 | Relay Plain | 3169465 | 102 and 105 | 105 and 108 | Bounded stop |
| [04](04.json) | sim-5 | Relay Plain | 3203966 | 320 each | 314 each | Army 1 won |
| [05](05.json) | sim-6 | Silence Ridge | 3555144 | 316 each | 314 each | Army 1 won |
| [06](06.json) | sim-7 | Silence Ridge | 4493552 | 321 each | 318 each | Army 1 won |
| [07](07.json) | sim-9 | Silence Ridge | 4515364 | 324 each | 322 each | Army 1 won |

The assessor supplied these package manifest identities separately. The reader's content hash was identical across the four packages and cannot distinguish them.

| Package | Manifest SHA-256 |
| --- | --- |
| sim-5 | `edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503` |
| sim-6 | `f0c2de6c946ff8828fa4dccbb568897805ab86a64ab13975411872967ded4a63` |
| sim-7 | `182d2d24dc8edf2ab2539280f6c7dab98a74916d6ee9a1ee87dfae5d47d4bf68` |
| sim-9 | `f336301d42dbb1ff6b99d12540b19cbedf7abdff7d7b5ff46adf098ac63f7034` |

## What matched

Each pair agreed on all decoded 3840 header fields, including the fixed start slots, command sources, settings, and seed. The raw headers differed in the order of entries in five SCR tables. These were `Options`, its `ClanTags` and `Ratings` tables, and both army setup tables. The comparison preserves the distinction between numeric and text keys. Each linked summary retains both file hashes, both header hashes, and both command hashes.

| Capture | Guest move | Host move | Guest self-destruct | Identical command bytes |
| --- | ---: | ---: | ---: | ---: |
| 04 | 110 | 113 | 155 | 11,194 |
| 05 | 109 | 111 | 153 | 11,134 |
| 06 | 110 | 112 | 156 | 11,209 |
| 07 | 110 | 114 | 158 | 11,246 |

The input times count earlier Advances. Both recordings in each completed pair contain the same commands through EOF. Source 0 moved entity 0. Source 1 moved entity 1048576, then selected that same entity for delayed self-destruct. The JSON records give both ground targets without rounding. Each stream contains one `ToggleSelfDestruct` and eleven `ModeratorEvent` records. The checker treats each moderator message as opaque text.

In 04 and 05 both clients reported army 2 defeated at tick 229 and army 1 victorious at 281. Both sent final statistics at tick 311 followed by GameEnded. Both readers reported GAME-ENDED at 311 and published matching states for every beat 0 through 313, including two shutdown packets. All seven checks at beats 0 through 300 agree across both readers and both sources in both recordings. Nine of each writer's fourteen reports occurred before the Advance for the reported beat. The offline check compares these directly because the native reader can skip them.

In 06 the defeat and victory arrived at ticks 233 and 285. The final [statistics sample](timing.md) was 311. Both readers reported the end at 315 and agreed on 318 states through 317, including the last two shutdown packets. Each source in each recording supplied all seven checks. Ten reports per writer were at the current beat. The verifier checks the final four live beats even when the statistics are earlier.

In 07 the two sides reported defeat at 237, victory at 289 and statistics at 311. Both readers reached the end at 319 and retained identical states through 321. The verifier matched all 14 reports in each file, including 11 sent at the current beat.

In 03 the shorter command region matches the longer recording's first 1,699 bytes. The readers agree through beat 102 and first differ at 103. Their checks agree at 0, 50, and 100. The host recording lacks source 0's beat-100 report. The guest recording contains that report after 103 Advances. Neither client sent a result. Both readers reported game-over at EOF and `ended=False`.

## Limits

Each client log contains ten warnings. They include missing initial preferences, a preferences type warning, missing voice files, and a background path lookup failure. The comparisons measure the logged setup, orders, live results, and independent replay states. They do not capture every original live state, exact live world coordinates, or headless process exit codes. The checks cannot establish compatibility with a stock client, a public service, or a different package on one side.

## Recheck the saved controls

Use the [offline verifier](../../../changes/2026-12-26-local-lan.md) in the project directory with the private assessor files. Replace `WORK_ROOT` with their parent directory.

```text
node tools/lan-evidence.mjs --bounded --expect spec/reference/fixtures/L04/03.json WORK_ROOT lanlocalpair03 relay_plain.v0001
node tools/lan-evidence.mjs --expect spec/reference/fixtures/L04/04.json WORK_ROOT lanlocalpair04 relay_plain.v0001
node tools/lan-evidence.mjs --expect spec/reference/fixtures/L04/05.json WORK_ROOT lanlocalpair05 silence_ridge.v0001
node tools/lan-evidence.mjs --expect spec/reference/fixtures/L04/06.json WORK_ROOT lanlocalpair06 silence_ridge.v0001
node tools/lan-evidence.mjs --expect spec/reference/fixtures/L04/07.json WORK_ROOT lanlocalpair07 silence_ridge.v0001
```

For another two-seat run, omit `--expect` and use the new run label and versioned map folder. Keep the new package identity and summary separate. The verifier reads existing files only.
