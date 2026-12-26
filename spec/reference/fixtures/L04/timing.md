# Statistics and terminal playback

The statistics payload describes the most recent player update. It can
precede the playback end. In capture 06 the two live loss notifications
were at 233, the two wins at 285 and the last player samples at 311.
Both independent readers reported GAME-ENDED at 315. Treating 311 as
the terminal beat would discard four live beats. The ten local server
controls in [the sample table](stats.tsv) independently expose this
distinction. The latest player update in each is the last beat congruent
to 1 modulo 10 at or before the server's final beat. An eliminated player
can stop updating earlier. This is an observed timing relationship for
these controls, not a guarantee about other builds or match modes.

For the two-player order test require the live loss and victory from
both peers and one complete final statistics and GameEnded sequence per
peer. Require both human samples to agree within and across the two logs.
Use each independent reader's explicit GAME-ENDED beat as the endpoint
for that reader. Reject an absent, duplicate, malformed, contradictory,
later-than-recorded or safety-limited endpoint. Require both endpoints to
agree and each to follow victory. Require the statistics sample to match
the last expected update at or before this beat. Keep the reported player
sample separately as `statisticsTick` when it differs from the endpoint.
Absence of this supplemental field on a completed control means equality.

Keep every command, state, check, timing and result comparison through
the reader endpoint. Continue to require the two shutdown states after
it. Count any divergence after the endpoint separately. A missing report,
an error within the intervening beats, a disagreement about the winner,
a clean exit without a completed result or a differing reader end still
fails. Remain explicit about the difference between playback states and
live client observations. The bounded control has no terminal beat or
statistics.
