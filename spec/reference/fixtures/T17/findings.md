# Projectile behavior at new firing angles

Only drift1 reproduced the full state on every beat of the 12 short stationary tests. Eight cases reproduced all three scheduled checks and all twelve reproduced every target health reading. The first state, view and ordered-entry differences coincide for each placement. The [results](results.tsv) show why neither matching health nor the scheduled checks suffice for full equivalence.

Each provider created 89 shots in the observed interval. **Only 88 have both sampled frames.** The last creation in farright1 occurred at beat 110. The observation stops at 110 and the first frame would have occurred at 111. Nothing was extrapolated. The [flight table](flights.tsv) therefore has 352 rows, two frames for each of 88 firings on both providers. The event and sample counts describe different intervals. Health losses include residual effects and need not correspond one for one to creations.

All four [translated placements](../T19/README.md) reproduced their three checks and target health. None matched the entire state. Their 32 observed launches provide a separate translation comparison.

## Later geometry change

The [revised bracket](../../../changes/2026-12-26-clevis.md) uses these observations for calibration. [Native follow-up](revision/native.tsv) compares only complete flight pairs. The prior geometry reproduced 57 of 168 pairs across 22 placements. The revision reproduced 80. Of those, 48 are from the original T13 set, 25 from T17 and seven from T19. The largest position error increased in farleft1, translated oblique1 and translated west1. No additional placement passed every state or every check. The per-placement worst error and the count of exact pairs answer different questions.

Run `node --test results.test.mjs` in this directory to recheck the recorded states, scheduled checks, sampled frames, health and prior exact counts. The follow-up contains summary measurements, so the new native trajectory counts cannot be independently reconstructed from those rows alone.
