# Same-plan rematch on Ember Terraces

The [two matches](fresh.tsv) used the same plan as [T25 sim-11 case 006](../T25/sim-11/trials.tsv). Both completed at beat 11,639 with team 2 winning on the independent field. Their live states, scheduled checks and replay states agreed across providers. Each recording covered all 233 scheduled checks in order. Neither recording was reused to start the other game.

The reader in each case read the UEL0303 level-zero model once and reported no selector errors. This rematch does not show that its weapon attempted a recoil. See [the earlier recording](historical.md) for a positive slider test. Both servers still reported a location lookup, 17 discarded-object warnings and a separate category parsing fault in EngineerTryRepair. No script change was made.

Stream identities use SHA-256 of the ordered scfa-re output lines with LF endings, including a final LF. The reader adds two states after the live interval. The different state file hashes between server and reader include that tail. The scheduled check files have identical length and contents. The rematch test verifies cross-provider stream identities, ordered check counts and the links to T25 and the historical comparison.
