# Native recordings and reciprocal playback

The existing engine records the launch and the ordered driver messages. Playback requires the corresponding independently installed world, rules and entities. Preserve the producer's bytes through transport, storage and playback. Keep the recording separate from diagnostics and launcher metadata.

Source references use `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Paths below start at `src/` unless marked `docs/`. V means `moho/misc/ReplaySessionSetup.cpp`, C means `moho/misc/CDecoder.cpp`, A means `moho/net/CClientManagerImpl.cpp`, and R means `headless/ReplayRunner.cpp`. **Policy** denotes the replacement's stricter checks for revision 1 S2, S4, S5 and T5/T10. These checks also apply when native code would continue with a warning.

## Open and own a recording

1. Complete the [peer launch](peer.md) and call `SCFA_BeginSession` before creating a recording. The header names the actual active game version.
2. A desktop session uses `VCR_CreateReplay(session,name)`. `/savereplay` overrides the per-profile destination. A standalone host opens a unique private sink with `VCR_OpenLinkStreamURI(destination,ELinkStreamMode::Write)`. Pass the owned sink into `SESSIONSAVE_BeginRecording(move(sink),session,canBeSaved)`. For a fresh game this calls `VCR_WriteReplayHeader` once. Never prepend a second header. A null sink or failed header is a recording failure. Never overwrite a previous valid match.
3. Transfer the returned stream to `SIM_CreateDriver`. The decoder receives complete merged messages, writes them before decoding, flushes on Advance and releases the sink on EndGame. A message present on disk can still have failed decoding. Check the session outcome and decoder diagnostics. Record the producer's byte count, digest and close status separately.
4. A `gpgnet://host:port/path` URI uses another TCP connection, independent of the [adapter socket](adapter.md). Use the approved launcher endpoint only. Native default port is 15000. Send one byte `50` hex for a write or `47` hex for a read, then the path including its initial slash, query and fragment where present, then one zero byte. Flush. The raw stream follows in the requested direction. No GPGNet command wrapper surrounds it. A viewer receiving a live stream must distinguish waiting for more bytes from EOF. Never follow a remote URI embedded in untrusted metadata.

Sources are V lines 93–162 and 185–251, `moho/misc/SessionStartup.cpp` lines 216–261, `moho/net/SessionSave.cpp` lines 2629–2689, R lines 600–603 and 1036–1054, and C lines 143–193, 285–295 and 581–585. A restored save can include earlier replay bytes. That case needs separate evidence and lies outside this fresh-start contract.

## Raw Replay v1.9 header

Read fields sequentially with no alignment padding. `B` means unsigned byte, `U16` and `U32` unsigned little-endian, `I` signed little-endian 32-bit, and `F` little-endian IEEE 754 binary32. `Z` is a byte string followed by one zero byte. A blob is I length and exactly that many bytes with no extra terminator. Negative lengths fail. `SCR` means one tagged value as defined in [peer.md](peer.md#shared-scr-values). Hex constants denote bytes. Quoted literals use ASCII.

| Sequence | Representation | Required content |
| --- | --- | --- |
| 1 | Z | Exact prefix `Supreme Commander v1.50.` followed by the session game version in decimal. The writer uses width four with space padding for shorter values. |
| 2 | Three bytes | `0d 0a 00` |
| 3 | 13 bytes | `Replay v1.9` followed by `0d 0a`. No zero byte here. |
| 4 | Z | The actual `mMapName` terrain path. Keep it distinct from `Options.ScenarioFile`. |
| 5 | Four bytes | `0d 0a 1a 00` on write. The server relies on all four. The native reader also tolerates an older `0d 0a 00` separator. Admit that variant only for a separately identified producer. |
| 6 | Blob | `mGameMods` as SCR. Empty blob, SCR nil or an empty table can mean no mods. Preserve the original encoding. |
| 7 | Blob | `mScenarioInfo` as an SCR table including the agreed options |
| 8 | B count, then count entries | Each source is `Z name, I timeoutBudget`. The ordinal is the zero-based source ID. Observers can have a source. |
| 9 | B | Cheats flag 0 or 1 |
| 10 | B count, then count entries | Each army is a blob containing one SCR setup table, followed by its source IDs as single bytes in ascending set order, terminated by `ff`. An empty set consists only of `ff`. |
| 11 | I | `mInitSeed` including its sign bit. The next byte, if present, starts a native command record. |

Require the declared source count to cover every source reference. `ff` denotes no source and can never be a player ID in that index space. Cross-check the complete roster, army order, authority sets, seed, cheat state, mods, terrain and scenario identities against the profile and independent launch record. Preserve shared-control arrangements only when the applicable profile defines them. Do not derive source IDs from army ordinals.

Sources are V lines 185–243, 260–291, 404–419 and 485–552, `moho/sim/FafGameVersion.cpp` lines 570–590, `moho/misc/LaunchInfoBase.h` lines 98–131, `moho/sim/SSTICommandSource.h` line 37, `scfa/core/streams/Stream.h` lines 169–230, `scfa/core/streams/BinaryReader.cpp` lines 102–152, and `online/FafReplay.cpp` lines 211–241.

## Recorded producer profiles

The assessor parsed three raw recordings from start to physical EOF without invoking the game. Compare the [T01 desktop](fixtures/T01/stream.json), [T03 complete server game](fixtures/T03/stream.json) and [T04 forced server stop](fixtures/T04/stream.json). T04 here means the `matrix-base` case. Counts and offsets are decimal, byte offsets are zero-based. The header length is the first command offset. The two blob sizes exclude the length fields. The final four triples give record offset, opcode, and total length. The `advances` keys are signed deltas and the values are occurrence counts. Use the sum of all deltas as an independent quantity, separate from playback packet count.

Each corresponding report table gives the offset of the VerifyChecksum command, sum of earlier Advance deltas, active source, referenced beat and hexadecimal digest in recorded byte order. See [T01](fixtures/T01/reports.tsv), [T03](fixtures/T03/reports.tsv) and [T04](fixtures/T04/reports.tsv). All three selected source 0 and contained a beat-zero report before the first Advance. T03 had 217 reports with all referenced checks equal to their live counterparts. Its final check represented beat 10,800 after 10,814 Advance deltas. T04 stopped at 52. Its file contains the startup check alone despite the live checks at 0 and 50. Preserve that gap. A replayed calculation of beat 50 is a separate measurement.

Each example ended in Advance without opcode 23. Only T03 has independent evidence of natural completion. A reader can report game-over after EOF in either case. For this particular server profile require exact physical identity against the producer's closed length and digest, contiguous framing, the complete set of independent live samples, an unforced terminal result and matching replay event. Report any missing embedded report even when independent checks pass. Require full source coverage for any mixed-peer claim. A new producer must establish its own closing convention. Never append a terminal opcode, synthesize missing reports or rely on an apparently successful EOF alone.

## Command records

Each record starts with `B opcode, U16 totalSize`, then exactly `totalSize - 3` body bytes. Total size is 3..65535 inclusive. No extra frame count or timestamp precedes the record. `V3` means three F values x, y, z. `Q` means four F values w, x, y, z. Entity IDs and command IDs occupy I. Preserve their bit patterns. The opcode column uses decimal.

| Opcode | Name | Body, in order |
| --- | --- | --- |
| 0 | Advance | I beat delta |
| 1 | SetCommandSource | B source |
| 2 | CommandSourceTerminated | Empty |
| 3 | VerifyChecksum | 16 raw native digest bytes, I referenced beat |
| 4 | RequestPause | Empty |
| 5 | Resume | Empty |
| 6 | SingleStep | Empty |
| 7 | CreateUnit | B army, Z blueprint ID, F x, F z, F heading |
| 8 | CreateProp | Z blueprint path, V3 position |
| 9 | DestroyEntity | I entity |
| 10 | WarpEntity | I entity, Q orientation, V3 position |
| 11 | ProcessInfoPair | I entity, Z key, Z value |
| 12 | IssueCommand | Entity set, issue data, B clearQueue |
| 13 | IssueFactoryCommand | Entity set, issue data, B clearQueue |
| 14 | IncreaseCommandCount | I command, I count |
| 15 | DecreaseCommandCount | I command, I count |
| 16 | SetCommandTarget | I command, target |
| 17 | SetCommandType | I command, I type. This type occupies four bytes. |
| 18 | SetCommandCells | I command, cells, V3 target position |
| 19 | RemoveCommandFromQueue | I command, I unit |
| 20 | DebugCommand | Z command, V3 position, B focus army, entity set |
| 21 | ExecuteLuaInSim | Z function name, SCR arguments |
| 22 | LuaSimCallback | Z callback name, SCR arguments, entity set |
| 23 | EndGame | Empty |

Use the native marshaller and decoder as the codec. The following field descriptions support validation and byte tests.

* An entity set starts with U32 count followed by that many I IDs. The writer enumerates the native set in order. Require unique ordered IDs of the same high-nibble entity kind. The count must fit before later fields.
* A target begins with B type. Type 0 has no additional bytes, type 1 adds I entity, and type 2 adds V3 ground position. Reject all others.
* Cells start with a nonnegative I count. Each entry has signed little-endian 16-bit x and z in that order.
* Issue data starts with I `nextCommandId`, I `unk04`, B `mCommandType`, I `mIndex`, then targets `mTarget` and `mTarget2`. Next read I `unk38`. Only when that value differs from -1 read Q `mOri` and F `unk4C`. Then read Z blueprint ID, cells, I `unk70`, I `unk74` and one SCR `mObject`. Empty blueprint ID means none. Require a valid resolution for a nonempty ID. No host pointers or memory padding occur here.
* Use the pinned `EUnitCommandType` mapping 0..39. The type byte in issue data must be below 40. Validate the full I type separately for opcode 17. Require clearQueue 0 or 1. Use the driver's constructor and allocator for new orders. Keep opaque fields intact in existing orders. A valid type number alone establishes no right to issue an order.

Sources are `moho/net/CMessage.h` lines 89–166, `moho/net/CMessage.cpp` lines 140–214, `moho/net/ECmdStreamOp.h`, A lines 351–361, 422–708 and 760–876, C lines 200–584 and 587–788, `moho/command/SSTICommandIssueData.h` lines 19–60 and 89–106, `moho/command/SSTICommandIssueData.cpp` constructor, `moho/containers/SCoordsVec2.h` lines 27–28, `moho/sim/SOCellPos.h` lines 32–33, `moho/math/Quaternion.h` lines 31–36 and `moho/render/camera/VTransform.h` lines 29–39.

## Reject incomplete or unsafe input

**Policy.** Preflight a stored file in full before session creation. For authorized live viewing enforce the same field checks incrementally before forwarding complete records. Withhold a completion verdict until closure. Keep original files immutable.

* For this profile cap the raw stream and outer body at 512 MiB each. Cap the outer JSON line at 1 MiB, each raw header blob at 16 MiB and each Z at 65535 bytes. Check lengths against remaining bytes and aggregate budgets before allocation. Require actual terminators. The native `ReadString` can return accumulated bytes on EOF. Reject incomplete records, extra payload bytes and unknown tags or opcodes. Treat valid files outside local resource limits as unsupported.
* Check the profile's [version and option rules](peer.md#admission-and-engine-options). Require a valid game version in 3835..3841 with approved data and no conflicting patch, mods, scenario or fixes. The native reader warns on newer versions and some local mismatches. Never rely on that tolerance. Do not enable `/noversioncheck` or `rep_PlayAnyVersion`.
* Start with no active source. A valid selection persists until a subsequent selection or termination. Source `ff` grants no authority. Do not accept other out-of-range sources, reselection after termination, a command requiring a source while none is active or an unauthorized callback. Source-independent Advance and terminal EndGame are distinct. Validate ownership changes against the running simulation. Native replay can filter a record after an invalid source. Treat any lost required input as failure.
* Require positive beat deltas and checked cumulative arithmetic within the session's supported signed beat range. The merged writer normally emits delta 1. A delta counts beats, including pauses. Retain every record in file order. Do not sort by checksum beat or treat one beat as one unconditionally advancing game tick.
* Run only allowlisted package code. Reject an unsupported debug, execution, cheat or callback record and the affected playback as a whole. Require exact callback identity, typed arguments and authority. Never skip the command and continue as a verified replay. Do not import paths from a recording outside the trusted catalog.
* For the canonical fresh recording require the native terminal EndGame record at the end and no bytes after it. An EOF without that record is incomplete under this profile. The native viewer can inject EndGame and an advance at EOF. Verify source bytes independently. Keep any separately evidenced producer with a different end convention in its own profile. Never synthesize bytes to repair an input.

Sources for these distinctions are V lines 410–482, `scfa/core/streams/BinaryReader.cpp` lines 102–152, C lines 143–194 and 581–585, A lines 1449–1487 and 1589–1600, `moho/net/CReplayClient.cpp` lines 177–239, `moho/net/CClientBase.cpp` lines 531–710 and `moho/sim/SimTick.cpp` lines 1588–1631.

## Outer FAF container

Recognize the outer format separately from raw files. Use `scfa::online::ReadFafReplayHeader` and `DecodeFafReplay` from `online/FafReplay.h` and `online/FafReplay.cpp` lines 19–110 and 311–358. The first byte is `7b`. Read one JSON object through the first LF. The body begins immediately after that LF.

| Selection | Body |
| --- | --- |
| Header `compression` equals `"zstd"` or body starts with `28 b5 2f fd` | Binary Zstandard stream |
| Legacy encoding | Base64 text decoding to **big-endian** U32 uncompressed byte count followed by zlib bytes. Require the exact output length. |

Both paths produce the original raw stream. The native decompressed limit is 512 MiB. Require complete compression frames and no unconsumed garbage. Reject conflicting declarations and unsupported encodings. Check any supplied `uid`, `featured_mod`, `mapname`, teams and version metadata against their applicable independent facts. Metadata alone cannot establish the played result. Preserve the original container for reciprocal tests. Its mandatory service metadata and delivery acknowledgements require a producer observation. Use the launcher-owned packaging path when supported. These engine functions establish a reader.

## Play and verify

For raw files call `VCR_SetupReplaySession(path,&reason,nullptr,0)`. For an already open raw stream use `VCR_SetupReplaySessionFromStream(move(stream),label,&reason,nullptr,0)`. The null command-stream output asks for a playback manager. A non-null output returns the remaining command bytes separately and skips manager creation. On failure retain the reason. Use the returned replay session with recording and multiplayer false, source `ff`, original source -1, replay client index 0 and local viewer index 1. Never send live lobby reports or inject viewer commands. Use the loader and driver sequence in [peer.md](peer.md#transfer-and-play) with replay pacing and `SCFA_BeginSession(true,...)`. Headless file playback enables issuing during pauses. A live stream requires its own network waiting behavior.

For an automatic check run the pinned headless build in an isolated tree. Replace the angle-bracket operands with absolute paths. Use one fresh process per trial.

```text
headless_x64.exe --replay "<raw>" /init "<init>" /prefs "<prefs>" /notelemetry /nobugreport /nosteam /nosound --focus -1 --checksum-period 50 --digests "<beats>" --state-digests "<published>" --disk-trace "<files>" --timeout 180
```

The comparison profile retains the engine companion files. `/nofaflua` changes companion substitution and is suitable only for a separately recorded diagnostic. Timeout is in minutes. Focus -1 is observer, otherwise use a zero-based army. The file trace covers successful accesses. Obtain separate evidence for missing lookups. Compare view-specific digests only at identical focus. A stock console build can carry embedded files. Check actual data origin before crediting standalone execution.

The comparison must satisfy all of the following.

1. Require a valid complete raw input, a matching launch and a terminal observation in the independent live record. Capture one `(source,referencedBeat,digest)` per checksum report plus the record offset. Separate the report's location from the beat it verifies. Require the independent expected grid per source, including first and last expected samples. Multiple sources may report the same beat. Reject duplicate pairs, missing or extra required reports, empty coverage, ignored comparisons, any disagreement and any split between live sources.
2. Compare native `--digests` at period 50. A different period changes the covered data. The engine compares an active source's report only for a beat at least `currentBeat - 128` and strictly below the current beat. Earlier or future reports can be ignored. A beat-zero report can also be filtered before the first advance. Account for every such observation separately. No skipped comparison proves equality. Keep `--state-digests` as separate per-beat evidence.
3. Require exit 0, no crash or timeout, positive `GAME-ENDED` observation, a final `VERDICT` with `ended=True`, `mismatches=0` and `crash=False`, and native game-over completion. Check winner or draw by army and the terminal simulation tick independently. The runner's `GameEnded` check accepts a non-nil value except boolean false. A keyword in a log alone cannot establish the event. Exit 1 denotes mismatch or another failed check, 2 incomplete, 3 crash or fatal error and 4 bad input or setup failure.
4. For each mixed host direction replay both producer files in both clients. Preserve each original, compare the entire agreed command and outcome evidence and identify the earliest divergence. Verify changed-sample, missing-source, wrong-outcome, truncation and malformed-record controls on private fixtures. [wire-vectors.json](wire-vectors.json) tests structure only. The first real peer-produced header, callback catalog, report grid and end sequence must come from authorized observations.

Sources are `moho/misc/SessionStartup.h` lines 86–108, V lines 346–391 and 543–594, `moho/net/CReplayClient.cpp` lines 66–75, R lines 310–338, 497–506, 600–603, 1022–1035 and 1413–1438, `moho/sim/SimChecksum.inl` lines 173–218, `moho/sim/SimDriver.cpp` lines 1018–1029, `moho/sim/SimTick.cpp` lines 1838–1843, `moho/net/CClientBase.cpp` lines 681–688, `headless/HeadlessMain.cpp` lines 56–65, 190–203 and 842–880, `docs/SWITCHES.md` under headless, and revision 1 `verification.md` T5 and T10.
