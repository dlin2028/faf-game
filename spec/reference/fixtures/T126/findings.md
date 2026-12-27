# T126. The location fault recurs on live Ferryman Steps servers

Both original-setting controls capped at 133 logged two arithmetic faults in
`GetBuildLocation` at `aiutilities.lua` line 3526. **All 44 distinct
requests at that cap had the fault**, including the all-default setup.
The two `BuildMult` values gave different live states but identical fault
counts. The [planned test](method.md) rules out the claim that only
`"5.4"` produces this fault in these trials.

This is a local sim-34 test with scfa-re revision
`3478e1617c8d20e97d5ec1789c58b70ebf759406` and FAF 3840, one authored
field, seed 9821, six AI seats and no player orders. The logs do not
place the fault on a particular beat, identify the army or establish
that construction stopped. No trial ended in a game result. The evidence
cannot establish the cause, original-map behavior, lobby compatibility
or exchange with another client.

## Controls

The historical `g04` case is T118 group 04 row 409. It contributes
no new launches. `read1` and `read2` each reopened its untouched recording.
Both reproduced all 97 reader states, both checks, the ordered registry,
AI selections and warning sequence after removing the physical root.
The fresh `b83` server produced the same recording byte for byte. Its
reader also matched the earlier history.

| Case | Last live beat | Last reader beat | Build warnings, server / reader | Target faults, server / reader | Prior advances for reports in beat order |
| --- | ---: | ---: | --- | --- | --- |
| g04 | 83 | 96 | 2 / 4 | 0 / 1 | 0, 64 |
| read1, read2 each | 83 inherited | 96 | absent / 4 | absent / 1 | 0, 64 |
| b83 | 83 | 96 | 2 / 4 | 0 / 1 | 0, 64 |
| b133a | 133 | 148 | 4 / 4 | 2 / 2 | 0, 64, 101 |
| b133b | 133 | 149 | 4 / 4 | 2 / 2 | 0, 64, 103 |

Both longer servers matched the short live interval. Compared separately
with the old reader's extra states, both matched 84–94 and differed at
95 and 96. The longer servers agreed on all 134 states, three checks,
AI selections and ordered warnings. Their recordings had identical
headers and report payloads. Report 100 moved by two advances. One
additional advance in `b133b` brought the total difference to 40 byte
positions including its seven trailing bytes. The readers differed at
147 and 148 and only the second published 149. None of those beats
belonged to the live comparison.

## Single changes and held trials

Use [T01](../T01/settings.json) in file order with [T118](../T118/method.md)
block 99, row 54, field index 24. The [typed choices](settings.tsv)
differ on 21 of 33 keys. The six selected archetypes on every process,
in army order, were `RushMainLand` three times, then `TurtleMain`,
`TechSmallMap` and `RushMainBalanced`. A reset changes one key of
`b133a` to its default. A set changes one key of the all-default `D`
to its original value. Each direction produced the following differences
against its own baseline on both roles through 133.

| Key | Differing live beats in each direction | Differing scheduled checks |
| --- | --- | --- |
| 06 UnitCap | 16, 34, 52, 70, 88, 106, 124 | none |
| 28 CheatMult | 1–133 | 50, 100 |
| 29 BuildMult | 63–133 | 100 |
| Other 18 keys | none | none |

D itself differed from `b133a` at 1–133 and checks 50 and 100.
All 42 changes preserved fault presence. Every server and reader at
133 or 233 logged four build warnings followed by two target faults.

The [method](method.md) predicts absolute fault presence for D and
the two multiplier arms. It compares each other single change against
its **observed** baseline. Of 43 predictions at 133, each role missed
two, D and `reset-29`. The runner's `fixed_prediction` instead assumes
fault absence for every request with `BuildMult="1.5"`. It missed those
two plus the 20 non-BuildMult set arms, since D already faulted.

| Held case | Prefix reference | Predicted fault | Actual server / reader faults | Earlier reader beats differing from extended live |
| --- | --- | --- | --- | --- |
| d233 | D | no | 2 / 2 | 144, 145 |
| reset233 | reset-29 | no | 2 / 2 | 147, 148 |
| set233 | set-29 | yes | 2 / 2 | 144, 145 |
| b233 | b133a | yes | 2 / 2 | 147, 148 |

All held live prefixes and scheduled checks matched through 133.
The second original control `b133b` also matched that prefix, with
reader-only differences at 148 and 149 against `b233`. Both scoring
rules missed two held server predictions. Playback scored the same
when applying those forecasts to readers. Across the 47 requests,
each role missed **4 using the observed baseline and 24 under the fixed
assumption**. The five control forecasts are separate. All five held.

## Process and recording evidence

| New cases | Servers | Readers | Live states matched to new servers | New reports | Extra reader states |
| --- | ---: | ---: | ---: | ---: | ---: |
| Controls | 3 | 5 | 352 | 8 | 70 |
| D and 42 changes | 43 | 43 | 5,762 | 129 | 603 |
| Held | 4 | 4 | 936 | 20 | 52 |
| Total | 50 | 52 | 7,050 | 157 | 725 |

Each new server exited zero at its requested cap with six empty outcomes.
All 52 readers exited zero with no crash, desync or mismatch.
The two repeat readers add 168 compared states and four checks against
the historical server. Overall readers emitted 7,943 states and 161
checks, including 725 states and zero checks past the caps.

The 50 new recordings had distinct hashes, one source-0 selection each,
7,599 total unit advances and 157 matching checksum payloads. All startup
reports preceded the first advance. Eight of 107 later reports arrived
at their beat, the rest one to 14 advances later. The last command
was an advance. Under the [T66 rule](../T66/header.md), the ordinary
parser rejected the enabled cheats flag in 26 new recordings plus the
two rereads. Each diagnostic read found only that issue at the reported
byte. Native playback used the unchanged recording. No cheat command
occurred.

The [process receipts](processes.tsv) separate 98 server and 101 reader
target faults from 198 and 208 build warnings respectively. Each process
also had one known `GetPreference` fault and six routine warnings about
application data, preferences, skipped pregame data and props.
The checker matched the target traceback through the platoon caller
at line 4878. It found no other fault or unclassified warning.

The [reader traces](access.tsv) contain 1,251,240 operations across new
runs. Every reader matched all 5,334 ordered registrations, opened the
field and recording, mapped the save and script and read the four
assigned commander models. Four distinct sets of operation and name
pairs occurred. Ordered traces varied even on the repeat readers.
Servers have no registry trace.

The first archived offline review stopped at `D / hosting`. It expected
the adjustable-speed suffix on a normal-speed launch. The corrected
review requires speed +10 without the suffix for `normal`, and with
it for `adjustable` (24 and 26 new servers respectively). Earlier
controls and options stayed identical across the closed reports.
This was a review failure. It adds no game attempt.

## Recheck the observations

Run `node --test spec/reference/fixtures/T126/evidence.test.mjs` from
the project root. The [test](evidence.test.mjs) needs only Node, T01
and the screened tables. A dash marks an inapplicable field.

* [Requests](requests.tsv) give the first occurrence of each typed
  setup. Hash the ordered key-value pairs as compact UTF-8 JSON.
  [Runs](runs.tsv) follow launch order. Controls reuse the original
  setup. Held runs reuse their prefix reference.
* [Histories](histories.tsv) store the longest matching sequences once.
  Take states zero through the cap and checks every 50 from zero.
  Append [tails](tails.tsv) only for the reader. Recompute each native
  sample file hash with decimal beat, space, lowercase digest and CRLF
  for every row. Check both roles separately.
* [Reports](reports.tsv) give source, zero-based byte offset, payload
  and cumulative prior advances. Rebuild the command bytes through the
  last advance and compare their SHA-256. The full recording and header
  hashes identify private captures.
* Receipt windows give rounded milliseconds from the first new launch
  receipt through each reader's process receipt. No windows overlap.
  The span was 324,883 ms including gaps. Individual trial durations
  totaled 284,734 ms, with 149,102 server and 120,275 reader process
  milliseconds. Process receipts hash the two fields `status` and
  `elapsedMs` in that order as two-space UTF-8 JSON with final LF.
* Each case pin covers a sorted file-to-hash object as compact JSON.
  Rehash the ordered label-to-case-pin object as two-space JSON with
  final LF after controls, options and held trials. The test also pins
  the eight tables together. Rechecking raw files, warning text,
  launches and provider operations requires the private evidence.

The review checked the [T118 inputs](../T118/method.md), production
sim-34 manifest, runtime pins and ordered mounts. It did not independently
rehash every installed file during each process. These SHA-256 identities
link the public observations to the closed review. The supplement cross-checked all 52 runner
verdicts, the three stage reports and the launch summaries.

| Input | SHA-256 |
| --- | --- |
| sim-34 manifest | `b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a` |
| Server | `d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b` |
| Reader | `4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284` |
| Sidecar | `316f493f92a8cb535d927a4b7f0cb779bf060d1ca1f7bd8b47898b2db580bcc3` |
| Runtime ledger | `8a2d6fec07f9a5cf35c7474ee1da33f4f5eea9e0d2bce13463d21ba284a3cd73` |
| Trial plan | `0ed23e60bc929b23694c87f153288d049d9000b9e38d8d531e366959ef2b087a` |
| Complete review | `434437dd4d806daec3843746a332d8e4573bc165a7bbfa31ff02c1c83dc4dce3` |
