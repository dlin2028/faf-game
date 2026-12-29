# T305 paired headless trials

Reproduce these trials with the [runner](../../../../tools/differential/README.md)
and the [measurement contract](../../../changes/2026-12-29-differential-tests.md).
Use the reference review role for all original input access. This table
covers local scfa-re replay readers on an independently generated test
field. It does not establish service play, stock map equivalence or
end-of-game agreement.

## Identities and scope

FAF 3840, engine 3478e1617c8d20e97d5ec1789c58b70ebf759406 and
the tool identities in spec/reproduction/pins.json were fixed on both
sides. The T113 trial 40 two-seat sandbox fixes the match options,
initial orders, seed 9821 and field layout. The scenario script issues
the actions. The two terrain recipes have separate pins. The ordered
reference mount identification array hashes to
a21a476bc1bad664f1af6809906fc02f650d9a68269453389d2113d03ed49141.
The candidate uses the recreated field followed by any declared pilot,
the same nine ordered FAF packages and then generated content.

* The installed sim-89 manifest hashes to
  3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731.
* Pilot8 uses that installation with a diagnostic override of 98 generated
  paths. The file list hashes to
  7be4bf1e1287e6bf6e59285312b17fa266d66b078297c92302c94836d89d4f9a.
  The proposed edition delta hashes to
  8516ee2776b0261254640736edc17999b335d9c14bdb6c8fff41c722f1e1f759.
  This comparison predates a new installed edition.

Each row of inputs.tsv identifies the scenario, recording, capture
runner, screened manifest and reference streams by SHA-256. Replays and
raw logs stay private. The reference writer and its replay reader
agreed through each cap. All three processes recorded the known
SessionInit GetPreference warning once per run.

## Comparison

Use the 16 standard cases, four guided cases from seed 3840 and the
UAL0301 pair from the reduced stationary trial. The other projected
reductions were untested here. Within all 11 pairs the additional
observations left the live streams and ordinary event order unchanged
on each provider. Report the two arms separately.

| Live measurement | Compared per provider | Unequal on sim-89 | Unequal on pilot8 |
| --- | ---: | ---: | ---: |
| States | 9,382 | 362 | 0 |
| Computed checks | 206 | 8 | 0 |
| Army-zero views | 9,382 | 362 | 0 |
| Ordered entries | 141,674 | 434 | 0 |
| Script markers | 40,327 | 12,668 | 0 |

Sim-89 matched all live streams in 18 of 22 trials and every marker in
11. Two ordinary failures reproduced under observation. The early
transport case first differed at state 259 on entity 50000001. The late
case first differed at 282 on entity 10000001. Both first differed at
check 300. The transport probe first disagreed at script tick 41 on
URL0001 slot 10. All 18 measured births disagreed on sim-89. Nine other
probes found point differences without live stream differences. The
reduced stationary UAL0301 case kept both first watch discrepancies at
tick 5 with identical unequal values. This result is limited to the
observed points. It cannot establish the collision decisions.

Pilot8 matched all 22 live streams and all markers. Strict matches were
zero on both arms. All trials had different shutdown tails. The late
transport probe lacks the native beat 350 report on the recording,
leaving seven reported mismatches for eight unequal computed checks
on sim-89. These capped trials never resolved the two army outcomes.
In scores.tsv the live flag covers the simulation streams, reported
mismatches and available results. Marker differences, missing reports,
post-window rows and strict flags are separate. A dash means absent.

## Mutation controls

Use only the ordinary and probe stationary trials here. The positive
control used the earlier pilot7 diagnostic list
17350172ee435822e0faef39c529e02155ab43ed4e986019c638b7eaccf3a450.
Each independent change raised one UAL0301 local Y by 0.125. The slot 9
variant list hashes to
9258e737336842cc89f76b79d697ba54c3baf391bcf91976d3507407d65ec7bf.
The probe detected a mismatch from tick 5 on 294 watch rows. The
ordinary trial survived. The slot 19 list hashes to
f530e947cbaa7e35aa4b9eaef3cd0b8ac6cf161852b6b5e95a08327d87c3d87b.
Both trials survived that muzzle change despite a read of the model.
Exercise the muzzle at projectile creation to close this observation gap.
