# Inspect a local development recording

Use Node 24 with a closed, operator-approved local file. The inspector reads Replay v1.9, FAF Zstandard and legacy FAF base64/zlib. It never starts a session, issues an order, imports a recorded path, calls Lua, connects to a service or changes the file. Keep output private. Complete JSON includes source names, owner IDs, settings, command payloads and the original header.

```powershell
node tools/replay.mjs .\trial.scfareplay
node tools/replay.mjs --advance-eof --diagnostic --json .\desktop.scfareplay
node tools/replay.mjs --peer .\peer.fafreplay
node tools/replay.mjs --native-peer --advance-eof .\adapter.scfareplay
node tools/replay.mjs --lan --advance-eof .\lan.scfareplay
node tools/replay.mjs --skirmish --advance-eof .\custom.scfareplay
node --test tests/replay.test.mjs tests/native-peer.test.mjs tests/skirmish-replay.test.mjs tests/evidence.test.mjs tests/trial.test.mjs
```

The last command reads synthetic vectors and reference tables under `spec/reference`. If they live elsewhere, set `REPLAY_SPEC` to the directory containing `reference`. The source inspector also loads the skirmish settings contract from the repository. Keep the tools with their source tree. The installed recordings browser uses the installed launcher.

## Interpret a receipt

The default output is a JSON summary. Exit 0 means the selected structural checks passed. Exit 1 means rejection or a file error. With `--diagnostic`, recognized unsupported content produces a receipt with `issues` and exit 2. Unknown opcodes, malformed fields, broken framing, invalid source selection and missing closure still fail.

The default `canonical` profile requires a terminal EndGame and no following byte. `--advance-eof` also permits physical EOF immediately after Advance for a separately identified producer. Inspect `closure.endGame` and `closure.finalAdvance`. The T03 natural finish and T04 forced stop both end with Advance. Neither convention proves a result. `closure.complete` and `playbackAuthorized` always remain false.

Local desktop and server data can carry numeric Timeouts, the version's named simulation fixes, or a missing ScenarioFile. The desktop can also give source 0 authority over both armies. A discrepancy between CheatsEnabled and the header flag remains a diagnostic issue. `--peer` requires a scenario path, peer timeout representation, human owner IDs and source order. It rejects explicit simulation fixes and nonhuman army controllers. Neither mode establishes identity or runtime ownership.

Use `--lan` for the observed two-human local profile, where each army has a separate command source. Use `--skirmish` for the [custom match profile](../spec/changes/2026-12-26-custom-skirmish.md). The latter uses the 3840 option table and the order declared for the field. Choose only one producer mode. A recording from another version of this provider can parse correctly and still diverge. See the [historical comparisons](../spec/reference/fixtures/T35/shoals/history.tsv).

Use `--native-peer --advance-eof` for the [two scfa-re adapter peers](../spec/reference/fixtures/L34/method.md). This profile checks a raw file, the five named fixes in their observed order, paired human controllers with distinct positive decimal owner IDs and the observed final Advance. It recognizes two specific callbacks for self-destruction and moderator events. Moderator text has no authority. A successful read cannot establish a live result, an unmodified peer or access to the FAF service. Keep `--peer` for the mixed profile.

## Use the reader in a local check

```js
import { readFileSync } from 'node:fs'
import { readReplay } from './tools/replay.mjs'

const receipt = readReplay(readFileSync('./trial.scfareplay'), {
  profile: 'advance-eof',
  producer: 'local',
  expected: { version: 3840, seed: 173 },
})
console.log(receipt.stream, receipt.reports, receipt.movements)
```

- `stream` uses the T03 and T04 stream.json fields. `stream.sha256` identifies the raw bytes. `container` identifies the original file separately and retains any outer metadata. `counts.Advance` counts records when present. `stream.delta` sums their signed deltas.
- `header.hex` preserves the complete header, including SCR key types, order and empty blob encoding. Decoded tables have null prototypes. Use the exported `scrKeys(table)` for typed keys in wire order. The JSON projection alone cannot convey numeric key types. `header.offsets` and each record's `offset` count bytes from the start of the raw stream.
- `records` preserves every decoded record in order. `orders` selects IssueCommand and IssueFactoryCommand. `movements` selects issue types ending in Move. Ground positions are `target.position` arrays in x, y, z order. An order records intent. Confirm movement, construction and simulation effects separately.
- `reports` retains the selected source, raw digest in recorded byte order, `priorAdvances` and referenced `beat`. `insideWindow` compares the reference with the preceding delta sum. It cannot show whether the engine compared that sample. Check the complete independent live grid per source, including beat zero and the final scheduled beat. T04 has a live beat 50 check absent from its recording.
- Pass `blueprints` as a Set of trusted unit IDs to resolve nonempty issue IDs. Otherwise such orders require `diagnostic: true`. Cheat, debug, execution and callback records remain unsupported. Diagnostic mode only decodes them as data.
- Supply independent `expected` values for any of `version`, `terrain`, `scenarioFile`, `scenario`, `options`, `mods`, `sources`, `armies`, `seed`, `cheats`, `size`, `sha256` or `metadata`. Each supplied value compares in full. Unspecified facts remain unchecked. When byte identity matters, supply the producer's closed raw size and digest. Metadata cannot replace a live result.
- A thrown `ReplayError` includes `code`, `offset` and `space`. Offsets refer to a field or failing byte in raw or container space. Decompression errors identify the body start when no precise compressed position is available.

The reader requires the exact [FAF 3840 revision](../spec/changes/2026-12-26-faf-3840.md) and the four-byte terrain separator. Other revisions fail with `VERSION` even in diagnostic mode. It limits raw and outer bodies to 512 MiB each, the JSON line to 1 MiB, each header blob to 16 MiB, Z strings to 65,535 payload bytes and nesting to 256. Local inspection also requires UTF-8, at most 32 MiB of decoded Z text and at most one million combined records, SCR values, entity IDs and cells. Numeric and text keys with the same projected property name are unsupported.

Before making a replay comparison, independently check the installed rules and data, launch agreement, authority changes, producer close status, native checksum and state coverage, replay event, terminal tick and result by army. The inspector cannot supply those facts or authorize playback.

## Compare two native Silence Ridge recordings

Use this check for the two-player [automatic](../spec/reference/fixtures/L33/method.md) and [custom](../spec/reference/fixtures/L36/method.md) controls only. Take the end beat from the native Sync result. For example, for an automatic control that ended at beat 275, run the following command from the repository root.

```powershell
node tools/native-control.mjs automatic host.scfareplay guest.scfareplay 275
```

Use `custom` for the private custom lobby. The [comparison](../spec/reference/fixtures/L39/method.md) requires both raw files, a matching typed setup, identical command bytes, one Move and one delayed self-destruct. A successful JSON receipt includes the two file identities, header byte differences and separate report positions for each source. Positions count preceding Advances. Reordering a setup table can change the header bytes without changing the typed values.

See the [six checked pairs](../spec/reference/fixtures/L39/findings.md) for delivery differences. Keep the receipt private until reviewed. Two copies of one file can pass, with `byteIdentical` true. Check the writers independently. The result leaves `playbackAuthorized` false. It cannot verify the supplied end beat or the outcome. The tool never launches a game.

## Compare the two FAF 3840 reference recordings

For the [two-seat SCMP_012 control](../spec/reference/fixtures/L27/README.md), run `node tools/peer-control.mjs HOST_FILE GUEST_FILE END_BEAT`. Use the two writers' raw files from one match and the independently observed reader end tick. The tool requires the [observed roster and command sequence](../spec/reference/fixtures/L27/compare.md), compares typed headers and command bytes, and checks both sources at each scheduled tick. It prints file identities, the order position and the report pairs. It leaves moderator text private and never launches a recording.

Compare those results against the [observed controls](../spec/reference/fixtures/L27/findings.md). A structural comparison alone cannot establish that either client simulated a given outcome. The general reader still reports these peer callbacks as outside its strict subset.

## Compare a private AI match

The [trial tool](../tools/trial.mjs) launches a server, records the file digest and byte size before playback, launches an independent native reader and checks identities again. Its [normal acceptance rules](../spec/changes/2026-12-24-trial.md) compare every live state and scheduled check, including the checksum commands carried in the recording. The native server and reader tools must be built separately for this diagnostic.

A recording can reproduce every live sample yet lack a scheduled verification command. That trial fails. A second edge case arises when the last recorded advance reaches exactly the result beat. With a trusted capture receipt and a complete live comparison, the tool can write [a separate observation](../spec/reference/fixtures/T43/terminal.md) to `boundary.json`. The strict verdict still fails and the command exits with a nonzero status. The extra observation is unavailable for an imported file. The optional trailing `--lead-ms N` changes command timing only for a local diagnostic server. Leave it unset for normal comparisons.

For a local AI plan add [`--outcomes`](../spec/changes/2026-12-26-outcome-option.md) to the trial command. The reader also exports private sync frames and lane sizes. The [outcome parser](../spec/reference/fixtures/T51/README.md) checks the end marker and each army's result against the actual server finish. The summaries retain separate recording and outcome verdicts. A missing check still fails a match whose results agree. Allow additional private disk space for these outputs. Do not distribute the raw captures.
