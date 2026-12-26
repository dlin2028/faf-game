# Desktop play and repeat observations

The three explicit starts F1, F2 and F3 produced identical 3,733-byte recordings on Relay Plain. Each reader reproduced all five recorded checks. The three readers agreed at every state through advance 247 and at both shutdown states. Direct play with the same seed and local faction selected two different enemy factions in three starts.

[The evidence](captures.json) covers 14 writers and 15 separate inspections. [The protocol](README.md) describes the eight timed starts. The earlier six controls tested [installation and play](../../../reproduction/bootstrap.md), [working directories](../../../reproduction/session-cwd.md) and [a duel with victory enabled](../../../reproduction/duel.md). No desktop writer supplied a live per-beat state trace. State equality here compares reader outputs. The experiments do not establish determinism for other inputs, commercial compatibility, or an enemy selection policy.

## Timed starts

The clients quit at tick 240 with no test input. Every recording ended with advance 247. Each reader supplied states 0 through 247 and shutdown rows 248 and 249. No row or report was missing. Every reader reported `game-over=True` and `ended=False`. No client issued a result notification.

The table counts unequal rows among 248 states, two shutdown states and five checks. The same number of recorded digests differed as reader checks. A first difference refers to the state or check label.

| Pair | Decoded header changes | Raw header equal | Recording equal | States | Shutdown | Checks | First state | First check |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| D1 and D2 | AI label and faction 3 to 4 | no | no | 248 | 1 | 4 | 0 | 50 |
| D1 and D3 | AI label | no | no | 0 | 1 | 0 | none | none |
| F1 and F2 | none | yes | yes | 0 | 0 | 0 | none | none |
| F1 and F3 | none | yes | yes | 0 | 0 | 0 | none | none |
| F1 and C1 | AI faction 1 to 3 | no | no | 248 | 2 | 4 | 0 | 50 |
| F1 and C2 | seed 173 to 174 | no | no | 218 | 2 | 4 | 0 | 50 |

D1 and D3 selected Cybran. D2 selected Seraphim. The sole differing shutdown row in each direct pair was 248. D1 stored the beat 200 report after 206 advances. All other reports in the experiment arrived after exactly the labeled number of advances. D1 still matched the reader digest for beat 200. F1 and C2 agreed at states 1 through 30 and differed at 0 and 31 through 249.

The complete F1 recording has SHA-256 `ec0513f26fc695c4cadfb79b32725116d13b89abbe9932b42eeb18504423efff`. The timed recordings shared every command byte after excluding checks and headers. Each contained a source selection, a resume, one local display assignment and 247 single advances. Focus 0 saw the commander at full health throughout. Each pair had equal packet bytes and different full view files. Only the recording path in the view header differed. The 5,334 ordered registrations agreed throughout.

The two launch modes used different setups. Each direct header listed one local source for four armies. Armies 1 and 2 both reported start spot 1 and team 1. The two other armies were civilians. Direct options included sandbox victory, cap `"500"` and `CheatsEnabled` set to the string `"true"` alongside a clear cheat byte. Each explicit header had two ready armies at spots 1 and 2, team 1, one source, all 33 typed [T01 defaults](../T01/settings.json), the scenario option and the engine fixes. Victory was demoralization, cap `"1000"`, and `CheatsEnabled` the string `"false"`. The source controlled both armies. All trials used an empty mod table, local faction 1 and rush AI.

## Controls and results

Each self-destruct targeted unit 0 once. The reader published the callback one beat after its position in the recording. The unit disappeared 50 beats later and stayed absent. The four direct trials produced no result or end notice. The finish controls used the scripted exit with a ceiling of 650.

| Control | AI faction | Prior advances | Callback beat | First absent | Final advance | Reader packets | Checks | Initial installation check after exit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| finish01 | 1 | 106 | 107 | 157 | 395 | 398 | 8 | rejected extra file |
| finish02 | 3 | 107 | 108 | 158 | 396 | 399 | 8 | rejected extra directory |
| finish03 | 1 | 106 | 107 | 157 | 395 | 398 | 8 | verified |
| finish04 | 1 | 105 | 106 | 156 | 394 | 397 | 8 | verified |
| duel01 | 1 | 117 | 118 | 168 | 279 | 278 per reader | 6 per reader | verified |

All native processes exited with status 0. The [first two failures](../../../reproduction/session-cwd.md) stand. The original working directory was the executable directory. Its unexpected 21,857-byte file still failed the later check. The second session moved the working directory outside the installation. The empty replay directory failed the earlier rule and passed the subsequent used-tree rule. Both failed launches lack a writer-close hash receipt. The closed recordings measured 4,906 and 4,913 bytes respectively. Both matched the later base reader's input identities before and after inspection. The first recording used a separate verified installation with the same manifest. Every other recording also matched its writer receipt.

The duel client logged defeat for army 1 at 193 with score -10, victory for army 2 at 245 with score 10, and the end notification. Both readers reported `ended=True` at beat 275. They emitted states 0 through 277. Their closing packets held three more moderator callbacks labeled 278, 278 and 279. The recording continued to advance 279 and contained no EndGame opcode. The native result came from client notifications and reader verdicts. No callback message supplied a result. The duel and base reader files agreed byte for byte for states, digests, registry and full player view. The base reader therefore replayed this recording without the added launcher module.

## Production and movement

[The factory input](../D07/README.md) produced the following orders in train01. Entity 0 built a factory. The factory reached displayed full construction and full health at 444, before its first production order.

| Prior advances | Published beat | Entity | Command ID | Action |
| ---: | ---: | ---: | ---: | --- |
| 138 | 139 | 0 | 0 | Build `ueb0101` at (47.5, 16, 119.5) |
| 582 | 583 | 1 | 0 | Produce `uel0105` |
| 612 | 613 | 1 | 1 | Produce `uel0101` |
| 626 | 627 | 1 | 2 | Set factory rally near (56.11334, 16, 130.16441) |

The client quit at tick 1,050. The recording advanced 1,057 times. The reader emitted 1,060 packets and matched all 22 reports. The final packet showed the commander, factory, engineer and scout complete with full health. The engineer reached (56.3, 16, 130.2) and the scout (54.5, 16, 128.4). Both moved more than three map units and ended within three units of the rally point. No game result followed.

All three build references resolved against the [unit registry](../T02/registry.tsv). ID 0 recurred at offsets 2,867 and 6,246. A static reader cannot establish its lifetime. The evidence keeps that diagnostic, the direct cheat discrepancy and both unsupported direct callbacks in each finish control. Every stream has a final advance at EOF and lacks a canonical EndGame record. The custom producer profile accepted the duel callback shapes. No static parse grants playback permission.

## Inspection limits and warnings

The assessor matched all three manifest files against the base and duel pins, checked the declared executable against the runtime ledger, and matched the launch receipts, startup build and postflight results. The receipts describe the full installation checks. This offline audit did not reopen the installed binaries. Every session had separate outputs and a distinct preference basename. All three recorded keyboard setting deltas were zero per session. No preference contents were read.

The first three finish sessions used sibling application folders. Each logged a failed application data lookup and seven file move warnings. The reader for finish03 also used sibling folders and logged the lookup warning. Other sessions used nested folders. Each later writer had a file with the requested basename under its private local application data folder. Persistence across launches remains untested.

Every writer reported missing installation preferences, empty initial preferences, missing voices, a preference type mismatch, two missing blueprint preference notices and a zero props notice. The direct writers also emitted a GRN value. Every reader retained the localization and missing active-mods global faults along with the initial preference, blueprint, voice and props warnings. The evidence preserves the order and repetitions. None of the 15 inspections reported a crash, desync, decode error or mismatch. The 100 recorded reports supplied 106 reader comparisons because the duel ran through both installations.

The [reader access checks](../../../reproduction/inspection.md) accepted all traces. Each reader accessed the required recording, initialization, installed Lua and manifest, generated map, save, script, prop and models, and seven companion packages. The traces describe the native readers only. The order of operations differed across every pair. Counts per operation and target agreed for D1 with D3, F1 with F3, F1 with C2 and both duel readers. F2 added one archive stat over F1. D2 had four fewer rows than D1. C1 had 95 more than F1. These row counts include repeated probes and virtual operations.

## Evidence layout and checks

Run `node --test spec/reference/fixtures/P02/captures.test.mjs` from the project root with Node 24. The portable tests use only built-ins and spec data. They rederive the registry hash, settings codes, order and packet relationships, labeled state and digest file hashes, and pair comparisons. They also reject damaged copies in memory. The aggregate data pin covers the remaining measurements. Repeating the original extraction requires the private captures.

* `runs` maps each trial to a launch receipt, recording facts and one or two reader results. `old` denotes the first rejected tree. `base` denotes the subsequent base installation. `duel` denotes the separate custom installation. A null `writerClose` or `after` marks an absent success receipt.
* `roster` rows contain zero-based army ID, scenario army identifier, start spot, team, faction, role, source and ready flag. `source` contains the command source ID and timeout budget. `opponentLabel` is an equality group for private display text.
* `reports` rows contain labeled beat, prior advances, source and digest. `checks` holds the reader digests at 50-beat intervals. Concatenate `states` and read 16 hex digits per successive beat from zero. The two final states follow the end beat or last advance. File hashes use decimal labels, a space, the digest and CRLF.
* `orders` rows contain prior advances, opcode, entities, command ID, type, blueprint, target, queue flag, offset and earlier issue offset. `callbacks` records prior advances, kind and entities. `events` holds the published beat, operation, kind and entities, including closing events. Final unit rows begin with ID, blueprint, position, health, maximum health and construction fraction.
* `pairs` compares D2 and D3 to D1 and the other four to F1. `first` is null when common rows agree. `onlyBase` and `onlyOther` count unmatched rows. `accessRows` compares positions after lowercasing physical paths and replacing the installation root and recording path with fixed tokens. Virtual lookups retain case. `ordered` and `sorted` hash these LF-separated operations with a final LF. Sorting retains duplicates.
