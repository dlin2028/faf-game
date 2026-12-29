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

Use `--native-peer --advance-eof` for [two](../spec/reference/fixtures/L34/method.md) or [three](../spec/changes/2026-12-27-three-seat-reader.md) human players in the scfa-re adapter profile. This profile checks a raw file, the five named fixes in their observed order, one source per human with distinct positive decimal owner IDs and the observed final Advance. It recognizes two specific callbacks for self-destruction and moderator events. Moderator text has no authority. A successful read cannot establish a live result, an unmodified peer or access to the FAF service. Keep `--peer` for the mixed profile.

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

## Compare one recording across builds

Use this check when deciding which installation to keep for a
trusted recording. It **runs the native simulation twice** and
leaves the file intact. Use Windows x64 and Node 24 or later.
Keep the repository and two distinct [supported installations](../spec/reference/fixtures/L43/method.md#command-and-scope).
The [native negotiation builds](../spec/changes/2026-12-27-native-36.md)
of sim-34, sim-36, [sim-37](../spec/reproduction/sim-37.md),
[sim-38](../spec/reproduction/sim-38.md),
[sim-39](../spec/reproduction/sim-39.md),
[sim-40](../spec/reproduction/sim-40.md),
[sim-41](../spec/reproduction/sim-41.md),
[sim-42](../spec/reproduction/sim-42.md),
[sim-43](../spec/reproduction/sim-43.md),
[sim-44](../spec/reproduction/sim-44.md),
[sim-45](../spec/reproduction/sim-45.md),
[sim-46](../spec/reproduction/sim-46.md),
[sim-47](../spec/reproduction/sim-47.md),
[sim-48](../spec/reproduction/sim-48.md),
[sim-49](../spec/reproduction/sim-49.md),
[sim-50](../spec/reproduction/sim-50.md),
[sim-51](../spec/reproduction/sim-51.md),
[sim-52](../spec/reproduction/sim-52.md),
[sim-53](../spec/reproduction/sim-53.md),
[sim-54](../spec/reproduction/sim-54.md),
[sim-55](../spec/reproduction/sim-55.md),
[sim-56](../spec/reproduction/sim-56.md),
[sim-57](../spec/reproduction/sim-57.md),
[sim-58](../spec/reproduction/sim-58.md),
[sim-59](../spec/reproduction/sim-59.md),
[sim-60](../spec/reproduction/sim-60.md),
[sim-61](../spec/reproduction/sim-61.md),
[sim-62](../spec/reproduction/sim-62.md),
[sim-63](../spec/reproduction/sim-63.md),
[sim-64](../spec/reproduction/sim-64.md),
[sim-65](../spec/reproduction/sim-65.md),
[sim-66](../spec/reproduction/sim-66.md),
[sim-67](../spec/reproduction/sim-67.md),
[sim-68](../spec/reproduction/sim-68.md),
[sim-69](../spec/reproduction/sim-69.md),
[sim-70](../spec/reproduction/sim-70.md),
[sim-71](../spec/reproduction/sim-71.md),
[sim-72](../spec/reproduction/sim-72.md),
[sim-73](../spec/reproduction/sim-73.md),
[sim-74](../spec/reproduction/sim-74.md),
[sim-75](../spec/reproduction/sim-75.md),
[sim-76](../spec/reproduction/sim-76.md),
[sim-77](../spec/reproduction/sim-77.md),
[sim-78](../spec/reproduction/sim-78.md),
[sim-79](../spec/reproduction/sim-79.md),
[sim-80](../spec/reproduction/sim-80.md),
[sim-81](../spec/reproduction/sim-81.md),
[sim-82](../spec/reproduction/sim-82.md),
[sim-83](../spec/reproduction/sim-83.md),
[sim-84](../spec/reproduction/sim-84.md),
[sim-85](../spec/reproduction/sim-85.md),
[sim-86](../spec/reproduction/sim-86.md),
[sim-87](../spec/reproduction/sim-87.md),
[sim-88](../spec/reproduction/sim-88.md) and
[sim-89](../spec/reproduction/sim-89.md) are recognized.
Put the [pinned](../spec/reproduction/pins.json) `headless_x64.exe`
and `scfa-lua.nx2` in `.tools-build\src` in the checkout.
Use only files you trust. The tool provides no network sandbox.

From the repository root, substitute your recording and two
existing build folders. Choose a new output folder on a local
drive outside both installations, the recording and the tools.

```powershell
node tools/compare-replay.mjs skirmish '.\game.scfareplay' '.\out\Local Play' '.\out\sim-34' '.\check-01'
$LASTEXITCODE
```

Choose the first argument by how the recording was made.

| Argument | Recording |
| --- | --- |
| `skirmish` | Desktop skirmish |
| `local` | Local server or local match |
| `lan` | Two-player local network game |
| `native-peer` | Two or three human players in the native controller profile |

Use a closed, raw `.scfareplay` from FAF 3840 with two to eight
armies, no mods and one beat per Advance. The native profile needs
one command source per player. Other profiles support up to two
sources. Both installations need the exact scenario. Keep the
input outside both builds. Use separate local directories with
ordinary files. Redirected paths, linked files, unknown manifests
and existing output are refused. The command checks the chosen
producer once. A rejected recording is left unchanged.

| Exit | What to do with the result |
| ---: | --- |
| 0 | The local replays matched. The measured states, checks, reports, end and outcomes agree. Keep the original recording. |
| 1 | The comparison is incomplete. Check input and reader errors. A stopped game may have equal samples and no verified outcome. |
| 2 | A value or report failed comparison. Check the first unequal beat and which source supplied the report. A measured difference takes precedence over missing evidence. |

Each reader has a two-hour limit and a private profile. Keep the
entire output private. When present, `comparison.json` records
both launches, identities, results, warnings, errors, ordered
report details and the first unequal values. A side's first
report failure can occur even when both computed histories
agree. The report refers to a beat. Its position counts earlier
Advances. A missing report beyond a forced stop cannot establish
a live mismatch.

Use `comparison.exit` for the verdict. `comparison.complete`
requires complete readings and successful coverage on both
sides. It can be false with two known ends if reports fail.
Later samples count as different only at shared beats. Disjoint
later rows give unknown. See the [qualification](../spec/reference/fixtures/L43/findings.md)
for examples. Check warnings separately. Matching histories
cannot establish correct AI behavior, identical statistics,
the original live result or compatibility through the FAF service.

### Three-player local check

The [three-seat reader](../spec/changes/2026-12-27-three-seat-reader.md)
read all nine earlier [Tufa Spurs](../spec/reference/fixtures/L44/method.md)
files from sim-34 and all nine from sim-36. Each of three sim-36
installations hosted once. All nine recordings played on the next
installation in desktop and headless mode. Each game ended at 403. The old
reader rejected every file at the roster. For a cross-build check,
use the command above with `native-peer` and both native builds.
In the first host rotation the sim-34 host file and a sim-36 guest
file each produced the same result on both builds. The host won at
beat 403, both guests lost and all 27 reports matched per file on
each reader. No measured state or check differed. All rooms ran
on one PC with local controllers. Service and original-client
compatibility remain unverified.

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
