# T757 · Two local commanders fight to game end

The [sim-132 Player](../T744/README.md) hosted twice and joined twice
on Syrtis Plateau. Each commander received one ordinary ground Move.
They closed to automatic firing range. Both armies received
**defeat -10** in every game. Both clients agreed on the order of
the two results and reached score. All eight live desktops exited
normally. Neither side issued a self-destruct command.

| Trial | Player | Per-beat logs | North defeat | South defeat | End |
| --- | --- | --- | ---: | ---: | ---: |
| m03 | Host | Yes | 3,485 | 3,485 | 3,515 |
| m02 | Guest | Yes | 3,485 | 3,481 | 3,515 |
| m51 | Host | No | 3,481 | 3,481 | 3,511 |
| m52 | Guest | No | 3,485 | 3,485 | 3,515 |

All [four games](trials.tsv) have distinct seeds. The two writers
within each game recorded identical command regions. Both sources
reported all 71 required checks. In each logged game the live
desktops produced identical ordered bytes through end. Together
they matched across 7,032 beats and 36,779,236 bytes per desktop.
The unlogged games have no live per-beat byte comparison.

The 16 clean headless reads covered 56,240 live states, 32 later
states, 1,136 checks and 32 army outcomes. The 16 installed reads
matched those results. The 16 separate diagnostic reads supplied
112,480 commander observations including absence. They matched the
clean runs on all five compared streams. The first damage was at
script tick 2,249 or 2,250. Both commanders reached zero health before the
results were reported. No first unequal live operation or replay
state was found in these comparisons.

Each live desktop and each clean read logged nine warnings and one
traceback. No observed desync or error accompanied them.
The local controller and private map path leave ordinary lobby
delivery open. The opposite desktop playbacks are a separate check.

## Reproduction

Use the [combat procedure](../../../changes/2027-01-02-syrtis-combat.md)
and the [T746 setup](../T746/README.md). Verify the same
[inputs](../T746/inputs.tsv), [mount order](../T746/reference-mounts.tsv)
and generated field on both desktops. The private controller supplied
the two seats on loopback. Each desktop used the pinned x64 scfa-re
engine, independent writable directories, a 1280 × 800 view and the
same explicit five-fix setting. Only the Player side used the sim-132
installation. The other side used the original FAF 3840 configuration
and a private map directory. Neither account sign-in nor a public
listing was involved.

1. Render [live.steps](live.steps) as UTF-8 with LF endings. Set
   `{delay}` to 10500 for Player and 8600 for the original-data
   desktop. Set `{camera}` to `516,36.921875,557` on the host and
   `530,36.953125,557` on the guest. Keep a separate file for each
   combination. Compare the actual step hashes in [desktop.tsv](desktop.tsv).
   Both commanders receive one ordinary ground Move. There is no
   attack command or finishing order. Use fresh seeds, profiles and
   recordings on each launch.
2. Require normal exits after both scores. Compare each
   [recording](recordings.tsv) by length, SHA-256 and header. Use
   `compareSyrtisCombat` from `tools/peer-control.mjs` with the two
   unmodified files, the independently observed terminal beat and the
   Player role from the desktop receipts. The command stream alone
   cannot identify the provider assigned to a seat. Check both
   commanders' source and entity, their [Move positions](moves.tsv),
   typed settings, every [scheduled report](checks.tsv) and the final
   Advance. Preserve the actual result order for each game, including
   simultaneous results. Each [live observer](observers.tsv) must
   report both [army results](events.tsv) and the end event.
3. Follow T746's headless procedure on both writers with both providers.
   Compare [the four reads](readers.tsv) by game. Keep beats zero
   through end separate from the two later state rows. Check each
   ordered Sync stream and its lane sizes, every report and result,
   and the registration order. Play the files again using the
   [two installed builds](../T744/README.md) in fresh output directories.

```powershell
node tools/compare-replay.mjs syrtis-combat $End $Role two-seat $HostTape $Player $Moved $OutHost
node tools/compare-replay.mjs syrtis-combat $End $Role two-seat $GuestTape $Player $Moved $OutGuest
node --test tests/peer-control.test.mjs tests/neroxis-combat.test.mjs tests/neroxis-combat-reads.test.mjs
```

## Reading the measurements

The [installed reads](installed.tsv) use the same headless executable.
Keep them separate from the live tests and reciprocal desktop playback.
The `states` column includes the two later rows. The report positions,
commands and Move columns use prior advance counts. Army results use
completed beats.

For a separate diagnostic playback, append LF and [observe.lua](observe.lua)
to the generated scenario script following [T688](../T688/README.md).
The combined SHA-256 is
`97435efd62697b02257da85cb3e5c7891a3fd58cc579831c37b6bd4f1fdd8414`.
Require identical state, check, lane, Sync and registry outputs to
the clean read. Use `measureCombat` in `tools/neroxis-combat.mjs`
on the ordered M757 lines. The trace covers both entities from
script tick 1 through end plus one, including absence. The [selected
samples](samples.tsv) store binary32 XYZ, WXYZ and health as hexadecimal
words. The [health changes](timeline.tsv) cover every decrease between
adjacent ticks. A decrease measures net health loss. The observations
do not identify the source of a hit.

## First attempt and exit control

The [first pilot](pilot.json) reached score, but a strict UI access
check rejected the uninitialized timer. Neither window responded to
a close request within nine seconds. Both were stopped by the guard.
Four subsequent diagnostic reads of those intact files agreed, but
the pilot is excluded from all passing totals. The replacement
control uses local time inside a UI coroutine. It waits at least
three seconds after the game-over flag before requesting exit.
The [replay control](replay.steps) passed on the original-data
desktop with T746 m51 before the next combat trial. Require the
emitted completion mark separately from the command echo.
