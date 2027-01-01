# T655 · Direct sight for 41 moving land unit types at rest

All 41 observers acquired the near target one tick after creation.
They still saw it on the removal tick and the next two ticks. Direct
sight cleared on the third tick after removal. None had radar contact
or a retained-only blip here. The middle target was 22 units away.
All 14 observers of radius 24 or 26 saw it. The four observers with
radius 22 did not. No observer saw the target at 32. This is one line
on one generated field. Do not generalize the occupied cells to other
positions, maps, moving observers or water.

## Replay comparison

Use the [specified schedule](../../../changes/2027-01-01-land-vision.md)
and [pinned inputs](identities.tsv). [Two native recordings](reference.tsv)
cover ordinary creation and removal and an observed repeat. On sim-127
[both reads](installed.tsv) agree with their respective references on
1,501 states and views, 31 checks and stored reports, 18,066 ordered
entries, and 86 or 5,306 markers per run. Neither army has a resolved
outcome at this cap. Extra output after playback differs on nine view
and entry beats in the ordinary run and one in the probe. The
[ordinary and observed reference tails](tails.tsv) differ too.

[Body intervals](bodies.tsv) use inclusive script ticks, world XYZ and
WXYZ. Expand by observer or target index and entity. An entity number
can recur after removal. Height and orientation settle after creation.
The [per-observer measurements](observers.tsv) and these intervals
reconstruct every event, including all 5,220 pose samples. Credit the
[41 intel operations](operations.tsv) only after checking that probing
does not change live behavior. No animated attachment was read here.

## Sensitivity

In a fresh candidate-only scenario change DALK003 from radius 26 to 4.
Two separate runs gave the same [first differences](diagnostic.tsv)
and [stream hashes](sensitivity.tsv). The observer changes at script tick
20 and lacks two expected sight contacts from 21 through 40. The ordered
views and entries differ at 61 beats beginning at 20. The state file
remains identical. Only the check at beat 50 differs. The engine records
one desync at beat 52. The control and fault have distinct stimulus
digests and use the same replay. The fault path cannot admit a recording.

Follow the [runner instructions](../../../../tools/differential/README.md)
to set the Syrtis field and create fresh directories. The reference
reviewer retains the original inputs and raw recording privately.

```powershell
node tools/differential/main.mjs plan --family vision --out $Cases
node tools/differential/main.mjs run --cases $Cases --work $Work --kit $Kit --pin $Pin --bin $Bin --out $Control
node tools/differential/vision-radius.mjs $Work $Kit $Pin $Bin $Control $Fault
node --test tests/differential-vision.test.mjs
```

The last command uses only screened evidence. No live match, installation
override, public lobby or post-game victory is claimed.
