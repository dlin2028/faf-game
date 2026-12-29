# T246 · AI games across data providers

Replay the 54 unchanged [T111 recordings](../T111/fresh.tsv)
using the [pinned FAF 3840 reader](../../../reproduction/pins.json).
Keep all recording hashes, including cases where recorder reports
failed earlier strict checks. Retain the same armies, authority,
order stream and end of input. Do not turn recorded reports into
a computed state or treat a truncated stream as game end.

Both arms use a separate empty profile, focus −1, hook /schook and
a private offline replay. Require the 5,334 registration rows in
order, the recorded revision and seed 4165. Verify file reads
and hash each recording before and after use. The replacement
arm uses the verified edition's nine packages and generated
content. Start at sim-85 and repeat with each candidate. The reference reviewer mounts only the same
independent field inputs alongside the [T01 inputs](../T01/pins.tsv).
Exclude other replacement resources from the reference arm.

For each case compare published state at every common beat, native
computed checks every 50 beats including zero and all army result
events. Require the same natural end, last result beat and outcome for
each army. Keep post-end rows separate. Report the first different
state and check, length discrepancies and any incomplete case. Record
historical report mismatches independently. A difference from the
historical writer can occur in both arms. Do not assume it distinguishes
the two providers. Require a second observation of a difference before
changing the implementation.

Use A16 and A29 as the initial checks. Continue with every other
field. Preserve all attempts. A pair on an independent field is a
simulation test. It cannot pass a stock map, lobby or ordinary
opposite-client replay obligation. No external pairing is involved.

## Counting

Join by T111 case ID. The file order there follows historical
execution batches. [Reference](reference.tsv) records the
SHA-256 of each tab-separated beat, state and check stream.
Use the header `beat`, `state`, `check` with LF throughout.
Emit a lower-case 16-digit state and a lower-case 32-digit
computed check or a dash if none. Use decimal beats starting
at zero and retain each tail row in the digest.

Compare up to and including the earlier of the two observed
end markers or the last shared state if either stream runs
out sooner. Leave additional shared rows after that limit in
the two tail columns. A length difference is independent of
the count of differing rows. Compare events in emission order,
including the result string, army and beat. Count the last
result per army separately, keeping exact time and result
distinct from a result match alone. A dash in an end column
means no match end was observed.

* `aligned-end` requires the same natural end, all results,
  equal events, stream lengths, states, checks and tails.
* `aligned-eof` means neither reader observed an end.
  All available rows and result events coincide. This cannot
  establish the outcome of the game.
* `different` covers every other pair, even when the final
  winner agrees. A dash in a first-difference column means
  no discrepancy of that kind in the shared live window.

The reference reader emitted 566,738 states and 11,361 computed
checks. Of 277 army slots, 117 have results in the 25 games
that ended. Another 48 have results in games without an end.
The other 112 slots have no observed result. The reference
run produced 1,137 script fault warnings. All 54 readers
reported historical disagreement. Count the native verdicts,
including 11,246 reference mismatches, separately from the
comparison between current readers. Neither agreement class
certifies a historical writer or an unmodified peer.

[Sim-85](sim-85.tsv) is the baseline. [Sim-86](sim-86.tsv),
[sim-87](sim-87.tsv), [sim-88](sim-88.tsv) and [sim-89](sim-89.tsv) repeat the full set.
Use the ordinary runs here. Keep all
probe overlays, edited prefixes and instrumented runs out of
those comparisons.

### Army events across unfinished games

The `results`, `sameResult` and `sameBeatAndResult` columns use
the reader's final player table. This table is empty until game end.
The `sameEvents` column compares the full sequence even when the
player table is empty. Use the separate event counts for
[sim-85](events-85.tsv), [sim-86](events-86.tsv),
[sim-87](events-87.tsv), [sim-88](events-88.tsv) and [sim-89](events-89.tsv) to check
individual armies in games that run out of input. In each arm
keep the last event per army index. Count distinct reference
and observed armies, extra observed indices, equal results for
the same index and equal results with the same beat. Missing
events cannot match. All 165 reference events have distinct
case and army pairs. Keep the earlier player totals for
reproducing those comparisons.
