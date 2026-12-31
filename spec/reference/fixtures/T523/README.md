# T523 · XSL0304 after loss of URA0104

Run the [walker trials](../../../changes/2026-12-31-walker-rider.md)
on sim-111 with seed 9821. Add zero through three preceding scouts.
All [four pairs](pairs.tsv) reach the large seat, attach at 41
and detach at 250. The [reference recordings](native.tsv) keep
all eleven checks per arm. The scripts [agree through 500](through-cap.tsv)
on their common streams. Retain the initialization fault on each
reference writer and reader.

## First difference

Each probe first differs at script tick 265. The [first water
decision](first-branch.tsv) and the first unequal completed state
can occur at different times. Each row below represents one
ordinary script and one probe.

| Scouts | Death | First changed slot | First changed draw | First state | First check |
| ---: | ---: | ---: | --- | ---: | ---: |
| 0 | 429 | 0 | 13 at tick 265 | 272 | 300 |
| 1 | 429 | 0 | 25 at tick 273 | 272 | 300 |
| 2 | 428 | 1 | 45 at tick 294 | none | none |
| 3 | 427 | 0 | 47 at tick 296 | 274 | 300 |

With zero scouts the timer reads root Y at binary32 `41400026`
on the reference and `413ffefe` on sim-111. The surface is
`41400000`. Both [draw streams](helper-draws.tsv) agree through
the scale draw. The reference waits at draw 13. Sim-111 draws
a lifetime of 162 and waits at draw 14. With three scouts
the state already differs before the first unequal random call.

## Measurements

Join [23 inputs](inputs.tsv) to the [local samples](values.tsv)
by channel digest. Use the [numeric bindings](bindings.tsv)
and the [synthesis rule](../../../changes/2026-12-31-walker-controls.md).
Check [actual reads](reads.tsv) against the [observed inputs](source.tsv).
Apply the current action phases throughout. When composing the
root, use the previous body during lift ticks 33 through 40 and
the current body elsewhere. This reproduces [21,798 readings](body-fit.tsv).
Using the current body throughout misses 384.

The [pitch fit](pitch-fit.tsv) at slot 9 precedes parent
composition and also affects slot 13. The inferred rotation
matches all 96 XYZ and forward samples. Reversing the order
matches 42 and omitting pitch matches none. This is a model
of observations without a target. Use the engine controller
during play. The [early stages](early-stages.tsv) and
[110 consumer rows](consumer-stages.tsv) distinguish reconstructed
rotations from measured XYZ and forward. The [eight helper births](sinkers.tsv)
have direct XYZ and WXYZ observations.

## Controlled changes

The [trials](trials.tsv) use [separate diagnostic layers](files.tsv).
The baseline loses 1,254 states, views and entries, 26 checks and
5,658 markers. Two arms keep live agreement. Only one also keeps
marker agreement. Restoring root 0 alone on 429 resolves the state
loss while both probes still disagree.

With root and torso alone the [helper births](torso/sinkers.tsv)
agree. The [leg paths](torso/first-chain.tsv) still differ. At
tick 280 on 428, slot 6 crosses the surface. Draw 32 becomes
a lifetime of 52, and both arms lose 218 states starting at 283
and five checks. On 427 the first state loss shifts to 275,
with 219 differing states and four checks per arm. The
[first changed draws](torso/first-branch.tsv) distinguish
these cases from the unmodified provider.

The full three-action layer `b-all` matches all 4,008 states and
views, 88 checks, 37,648 entries, 13,014 markers and 197 helper
draws. All eight runs still have [shutdown differences](tails.tsv).
These trials stop at a cap and do not establish full match outcomes.
