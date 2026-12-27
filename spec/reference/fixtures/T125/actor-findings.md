# T125. A ship name alone reproduced only part of the attack history

All 16 attacks that changed a physical record under an older spare name
matched the assigned [T122 control](../T122/actor-findings.md) on live
states and scheduled checks. Six of the 16 attacks that put a new name
on an older record failed the state comparison. Four also failed the
check comparison. Both hold trials agreed across all twelve installations.

The [method](method.md) names slot 32 first and slot 38 second.
B and J select the whole older or newer joint. P takes the newer record
and keeps the older name. N takes the newer name and keeps the older
record. Replacing P with B and N with J gives the predicted control.
BB, JB, BJ and JJ use T122 B, C, H and S.

## Where the predictions failed

The [six donor failures](actor-scores.tsv) were all automatic fire.
The two state counts cover beats 0 through 170 and 171 through 220.
The [packet and ordered entry frames](actor-pairs.tsv) differed on the
same beats as the states in each case. Each reader agreed on those
intervals. All comparable ordered action streams agreed.

| Target | Trial | Control | First and last unequal state | First 171 | Last 50 | Unequal checks |
| --- | --- | --- | --- | ---: | ---: | --- |
| Land | NB | JB | 21 and 217 | 103 | 35 | None |
| Land | NJ | JJ | 21 and 217 | 103 | 35 | None |
| Air | NB | JB | 74 and 220 | 45 | 34 | 150, 200 |
| Air | NJ | JJ | 74 and 220 | 45 | 35 | 150, 200 |
| Air | BN | BJ | 11 and 220 | 160 | 50 | 50, 100, 150, 200 |
| Air | JN | JJ | 11 and 220 | 160 | 50 | 50, 100, 150, 200 |

Land NB and NJ each differed at 138 states despite matching all five
checks. The differences came and went between checks. The table gives
the outer limits. The [pair rows](actor-pairs.tsv) give the exact intervals.

Two more of the 144 pairs failed a prediction. Air BJ against NJ and
PJ against NJ first differed at 74 as predicted. Both remained unequal
at 81. They agreed at 82 through 113 and differed again at 114.
The other six air pairs with a name change at 32 regained equality at
81. All eight agreed at state 100 and differed at check 100.

Across 960 [role scores](actor-scores.tsv), 76 failed. These comprise
24 state streams, 16 check streams, 18 packet streams and 18 ordered
entry streams. Each row lists all roles with that score. Actions use
event order across the trial. The held checks comprise check 200 only.

## What changed on the ship

The script sampled slot 32 on land and 38 against air. With only the
sampled name changed, N kept B's [position and direction](actor-positions.tsv).
P followed J. Changing the sampled physical record changed position
at every sample from 8 through 218. The [direction differences](actor-placements.tsv)
covered 12 through 218 on automatic land and 11 through 79 on automatic
air. On automatic air, changing the name at 32 also separated the
positions and directions at 38 from 115 through 218. An unsampled slot
has no placement result.

All 7,289 [string requests](actor-lookups.tsv) for the two names on new
installations behaved as predicted. Of these, 7,277 resolved to the
intended slot and 12 missed. All 10,128 numeric requests resolved.
Of 64 trial and slot combinations, 32 had no string attempt.
[Request changes](actor-requests.tsv) count additions and omissions by
API, left to right. The only donor difference was land NJ with two
fewer emitter calls and one fewer projectile call for slot 32 than JJ.
The `all` rows are totals.

All 12 new attacks with [gameplay faults](actor-faults.tsv) remain
failures. The observer saw eight missing `CannonBarrel_L` emitters,
four missing `AA_Barrel_L02` emitters and eight missing `Torpedo_L`
emitters. The cannon failures followed sample 21 on land and 74 on air.
The anti-air failures followed 11. Every automatic air trial retained
the torpedo failure after 82. All four roles recorded the same failures,
giving 80 fault rows.

The [aircraft](actor-births.tsv) entered [Water](actor-layers.tsv)
at sample 71. On BN and JN, three [ship damage callbacks](actor-hits.tsv)
preceded a [health drop](actor-losses.tsv) from 500 to 485 at 72.
Their controls had four callbacks and fell to 480, as did PJ and NJ.
No land target lost health. These observations do not assign the
combined loss to one rack or isolate a field within a physical record.

[Combat totals](actor-combat.tsv) separate [aim](actor-aim.tsv) and
[direction](actor-directions.tsv) from actual [observer calls](actor-native.tsv).
The call rows add root and wake emitters to the earlier [T122 muzzle
observations](../T122/actor-native.tsv). An ordinal locates a query in
playback. It gives no simulation time. The 442 projectile requests
include 22 after the last direction query. Subtracting hold births
by beat and army leaves 420 [extra live births](actor-projectiles.tsv)
with later updates. The [shutdown births](actor-later.tsv) include
22 per reader. A request alone cannot establish a birth.

## What the receipts cover

The [48 new runs](actor-runs.tsv) used local FAF 3840 on the sim-33
background. Each installation ran Relay and the clock before the four
attacks. The [224 roles](actor-roles.tsv) all failed strict startup
with the same profile warning and five-line stack as their respective
Relay controls. The [process and report verdict](actor-verdicts.tsv)
allows that startup exception alone. All 176 readers registered 5,334
identifiers. Each of the 96 attack readers read the active ship model.
An independent recount reopened the 48 runs and 24 historical controls.

All 176 new [reports](actor-reports.tsv) matched their computed checks.
Every attack pair differed in at least one report delivery position.
Ten such pairs had equal report values and equal Advance totals.
Across all 144 pairs, 119 had unequal Advance totals and 11 had
identical recording digests. Commands other than reports matched over
their common extent. [Shutdown rows](actor-tails.tsv) retain differences
in the shared tail and the additional rows on either side.

The [offline tests](actor-evidence.test.mjs) reconstruct each live
history by applying [changed beats](actor-states.tsv) to the assigned
[T122 states](../T122/actor-states.tsv). The [recording layout](actor-order.tsv)
uses one-based ordinals, zero-based byte offsets and counts of prior
Advances. Its SHA-256 covers space-separated ordinal, offset, size,
prior count and report beat with LF after every row. A dash marks
an inapplicable value. Position and direction hashes each use the sample
number and three components in the same text format.

[Within-recording differences](actor-within.tsv) use zero-based positions.
[Between-recording differences](actor-ordered.tsv) use one-based positions.
Both omit equal rows of equal length. Read order differed even where
the sorted reads agreed. No capped trial establishes a completed game,
an original transform or exchange with an ordinary FAF player.
