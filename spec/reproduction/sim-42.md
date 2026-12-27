# Sim-42 · Commander weapons and gate launches

The [13 commander recordings](sim-42-recordings.tsv) went from eight
matches to thirteen. All 6,823 live states, 147 checks and 81,628
ordered entries agree. The earlier movement comparison still differs
at beat 12. Neither long AI match reproduces its original end.

## Install

```powershell
.\build.ps1 -Edition sim-42 -LocalLauncher -Output 'out\Commander Play'
.\build.ps1 -Edition sim-42 -LocalLauncher -Output 'out\Commander Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-42 'out/Commander Play/content' --exclude-root field --exclude-root maps
```

Use a fresh destination. Open `Maps.cmd` in that installation.
Historical playback uses the same edition without a launcher flag.
Use `-NativeLauncher` for private tests of the adapter plan. All
three builds verified 6,500 files. The plan passed in Windows
PowerShell and PowerShell 7. No service match occurred.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `7d70eaf273eb355f2d066658ddeb2c0c80b8451665257285145148e147dfe542` |
| Local | `a9ba2fa2d7a93ad41aa60bfc487465cc2c936234537ea2a03e10c082a3e79a02` |
| Native | `b15b0a40944b00a9cbc239bf62f3ec3bbe0c4d7d7b64f5de9c84cc4959556e97` |
| Independent | `4666a4de88a6c88db58f18c5d1213b7452f5e8c02c509367aa1f22778ab176d0` |

For the [independent assembly](sim-36.md#install), select sim-42
and include [the forms](../forms/sim-42/changes.jsonl) and ledgers
through [these nine changes](sim-42-changes.tsv). Two independent
builds agreed with the producer on 6,295 files and 2,667,616,293
bytes. The 6,486-file installation with the [191 runtime inputs](../reference/runtime-inputs.tsv)
passed the sim-42 check. Sim-41 rejected it on the Aeon walk.

## Commander orders

Use the [split frames](../changes/2026-12-27-commander-frames.md).
Keep the actual named targets and each intermediate support. Rewriting
only the final launcher point recovered both hits but left 150 wrong
projectile entries. Rotate and translate at each joint with the
engine's own precision. Express the existing walking motion relative
to the new hips and torso. No new reference animation enters the build.

* Use the eleven [stationary exercises](../reference/fixtures/T11/README.md)
  and [distance cases](../reference/fixtures/T12/pins.tsv) through 110.
  Four holds, four attacks, near, short and oblique now match every
  publication, check and view record. Attacks 2, 3 and 4 restored
  40, 80 and 40 states respectively. Attack 2 already passed all
  scheduled checks. The group restored 200 ordered entries.
* Use [the tactical orders](../changes/2026-12-27-counted-launch.md)
  on T113. `tac` is UEL0001 and `silo` is XSL0001. Both original-data
  servers repeated exactly on live states and checks. Play their
  unmodified recordings at focus −1 with the pinned reader and army
  zero entries. Verify the full 5,334-row registry. In a separate
  observation check the outlet, launcher ID, first projectile, ammo
  and target. Both normal and observed replays match through 2800.
  The baseline failed on the missing selectors. The corrected shots
  consume ammunition at 2117 and 2116 and remove the targets at 2199
  and 2193 respectively. The nuclear conversion is a separate order.
* For each live beat compare the complete ordered packet. To count
  changed keys in the ledger use the union of (beat, lane, entity).
  Count a differing value, absent entry or extra entry once. In the
  combined group sim-41 disagreed on 1,531 states, 32 checks and
  1,940 entry keys. Sim-42 restores them all. Keep post-cap packets
  outside the comparison.

The [selector inventory](../inventory/attachments.md) now has 105
unresolved pairs. Twenty of those are absent on the reference as
well. Keep those absences and check the active consumer before
adding a point. The five level-zero models and four authored walks
are the only changed output files. [Visual limitations](sim-38.md#visual-scope)
remain.

## Gate

Repeat the [T77 placements](../changes/2026-12-27-gate-launch.md).
Across four headings and 68,408 total entries, all 2,960 live
projectile updates now agree. The oblique case recovered 138.
The independent gate-only replacement on the reference provider
matched all live records. It had an extra shutdown view at 65 on
west and oblique. On the installed provider, each heading retains
95 differing entries from two moving beam owners. All 47 differing
URL0001 entries changed value when the new walk was included.
None became equal. Do not substitute the gate-only result for the
full provider.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order 1, 1, 2, 4,
3, 3, 4, 2. Check the four actual commander model and walk pairs
in faction order, plus the URB0304 model on final3. Each pair of runs
agreed through beat 60. Runs 2 and 8 each emitted one extra shutdown
packet. Report those separately.

| Recording | Differing live entries | First beat | Actor |
| --- | ---: | ---: | --- |
| final1 | 80 of 15,530 | 14 | Two UEL0301 pods |
| final2 | 42 of 15,036 | 13 | UAL0401 beam |
| final3 | 95 of 17,102 | 12 | URL0001 and URL0402 beams |
| final4 | 0 of 12,424 | — | None |

Sim-42 retains 217 differences in 60,092 entries and one exact replay.
At [the earlier baseline](../reference/fixtures/T114/findings.md)
there were 1,130 starting at beat 5.

## Longer runs and regressions

* Play the [229 setup recordings](../reference/fixtures/T04/runs.tsv)
  in the private assessor with the identified original map supplied
  only for that test. Use all [18,113 states and 578 checks](../reference/fixtures/T04/samples.tsv).
  228 agree completely. Only `matrix-ai-techcheat` differs. All
  152 states from 399 through 550 and four checks starting at 400
  still disagree. This also preserves the five other
  [construction controls](../reference/fixtures/T37/x1-play.md).
* On [T07](../reference/fixtures/T07/samples.tsv), use the independent
  Relay Plain field. The reference ends at 6,427. The sim-41 reader
  did not finish naturally. Sim-42 ends at 5,475. Against the live
  reference there are 5,416 differing rows, 950 absent rows, 108
  differing checks and 19 absent checks.
* On [T03](../reference/fixtures/T03/samples.tsv), supply SCMP_012
  privately as in T04. Sim-42 ends at 6,447 instead of 10,815.
  There are 6,388 differing rows, 4,366 absent rows, 127 differing
  checks and 88 absent checks. Both long comparisons include two
  reader rows after the local end in the overlap. Both first change
  at 62 and miss the first check at 100.
* On T07, independent probes found URL0001 moving on 60–102 and
  building from 103. The model alone changed its beam. Adding the
  walk changed two helpers from 107. The beam agreed again at 111
  through 180. The full sim-41 and isolated pair agreed through the
  measured prefix. This localizes a movement issue without establishing
  a replacement motion rule.
* The [31 combat and cargo cases](sim-41.md) retain their live streams,
  including 7,680 states, 171 checks and 102,798 entries. The six
  hold-fire controls retained theirs. Stored checks from an earlier
  writer can still disagree. All 19 [carrier cases](../reference/fixtures/T82/regression-cases.tsv)
  agree on 3,659 states, 88 checks and 54,995 entries.

These are local comparisons on pinned scfa-re. Existing FAF lobby
host and guest acceptance, unmodified peer replay exchange, standalone
original maps and full-match equivalence remain open.
