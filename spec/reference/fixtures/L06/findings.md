# Two-way local play between implementations

The ordinary installation and the [spec-only build](../../../reproduction/REPORT.md) both hosted and joined a completed match on Silence Ridge. Both clients ran the same pinned Windows x64 engine with the same nine packages. This was a private loopback test. The [installed FAF 3840 peer trials](../L02/README.md) used a separate controller and different inputs. Neither exercise used the FAF service.

| Case | Host | Moves by South and North | Self-destruct | South lost | North won | Reader end | Matching states | Advances | Strict result |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [01](01.json) | Standard | 98, 105 | 134 | 209 | 261 | 291 | 294 | 300 | Pass |
| [02](02.json) | Rebuilt | 96, 104 | 132 | 209 | 261 | 291 | 294 | 301 | Fail, later reports |
| [03](03.json) | Rebuilt | 97, 105 | 134 | 213 | 265 | 295 | 298 | 300 | Pass |

The wait after the actions was 52, 70 and 52 seconds respectively. All six clients closed with status zero and the three system hotkey settings were unchanged. The two peers in each run agreed on the defeat, victory and statistics. The final statistics were at beat 291 in every case. In case 03 they preceded the reader end by four beats.

The six opposite-provider readers each loaded 5,334 ordered registrations. Both readers in each case reproduced every scheduled check from 0 through 250. Each source reported all six. The state files, digest files and full command streams matched within each pair, including the two additional reader states after the reported end. The recording headers have different byte sequences with five reordered tables. The comparison checks the decoded values. There were ten warnings in each client log. Replay state files describe playback, not a recording of every live state on the network.

## Preserve the failed second case

The strict verifier failed with `Unexpected or differing source 0 checksum at beat 300`. The [additional comparison](after.md) identified a pair of reports at 300, one from each source in each recording, well past the reader's last sample at 293. All four instances have the same value. No independent digest exists at 300. The 12 covered reports per recording in the table's underlying receipts exclude these two. Neither the diagnostic nor the additional attempt changes the original verdict.

Run `node --test spec/reference/fixtures/L06/observations.test.mjs tests/lan-evidence.test.mjs` to validate the receipts and synthetic negative controls. The regular CLI in [the comparison tool](../../../../tools/lan-evidence.mjs) applies the strict check. The assessor needs the private logs and original recordings to rerun the comparisons. Receipts contain counts and file identities, without recording contents or private addresses.
