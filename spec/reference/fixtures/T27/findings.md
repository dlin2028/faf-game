# Faction 3 start controls

The initial [57 substitutions](runs.tsv) isolate the first-beat
difference in the twelve affected short T04 cases. The other seven
starts have no faction 3 army and do not read the generated model. All
20 empty controls reproduce the reference. In the twelve affected
starts the model alone changes state at beat 1. A walk was requested
on the six AI cases only. [Four paired army views](entries.tsv) put the
first changed entry on the collision beam, family 5, at beat 1. The
observer does not expose the model data. T03 uses the same commander
in a longer reference recording.

## Independent candidates

We froze each design and compared the same 19 short inputs, then T03.
Each model-only test substitutes only the level-zero URL0001 model
on the private reference profile. Full means the proposed model over
the sim-8 profile, with that profile's ordinary generated walk except
for F5 and F6. Those two also substitute the mechanically rebased walk,
where requested. All comparisons use the same private maps, recording,
executable, registry and unfocused state. Inspect the separate
[synthetic comparison](outcomes/README.md), [F5 comparison](origin/README.md)
and [F6 comparison](compact/README.md) for holdouts.

| Variant | Short passes, full | Different states of 6,983 | Failed checks of 158 | T03 end, model | T03 end, full |
| --- | ---: | ---: | ---: | ---: | ---: |
| sim-8 | 7 | 3,612 | 72 | 10,615 | 5,747 |
| F1 | 7 | 3,432 | 69 | 10,615 | 5,747 |
| F2 | 13 | 3,120 | 63 | 10,615 | 5,739 |
| F3 | 13 | 3,120 | 63 | 10,615 | 5,739 |
| F4 | 7 | 3,252 | 66 | 10,615 | 5,747 |
| F5 | 13 | 3,120 | 63 | 10,615 | 5,851 |
| F6 | 13 | 2,940 | 60 | 10,615 | 5,851 |

F3 retains the improved player counts and has more exact synthetic
starts than F2. F4 loses the three- through eight-player cases. F5
corrects [stationary helper placement](../T30/findings.md). F6
retains that gain and all previously passing synthetic cases. Four
individual states regress in one already failing withheld trial.
The F6 choice and the reasoning behind its dimensions are specified
in [the compact bearing](../../../changes/2026-12-26-compact-bearing.md).

The [F1 through F5 table](proposals.tsv) and [F6 table](compact.tsv)
record each arm individually. One different sample means a different
observed value or a missing live value. Missing is included in different
here. Tail counts reader data beyond live. For fixed, lost and changed
compare each live index with sim-8. A different value where both miss
the reference contributes to changed only. Check offsets are game beats,
not report ordinals. The loaded flags mean a positive read in the test
overlay. A false walk flag can also mean that a walk came from the base
profile.

In all six remaining F6 cases the first state difference is now at
61 and the first failed check is at 100. No candidate passes T03.
Its expected end is 10,815. [T31](../T31/README.md) separates the
two changes on the later cases. Run `node --test proposals.test.mjs`
in this directory to check coverage, arithmetic, identities and
rejection cases. These checks do not reproduce native runs.
