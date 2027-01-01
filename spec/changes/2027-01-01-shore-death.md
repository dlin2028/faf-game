# T648 · Death while the rear assembly is moving

Use the [generated crossing](2027-01-01-generated-shore.md) with the
same field and save, seed 9821, held commanders and unchanged automatic
weapons. This test extends coverage of a transition. It makes no
prediction about a divergence.

## Two timings

Create the land URS0201 at (451, 27.1796875, 610) on script tick 5.
Move to (451, 25, 632) at 50. Place the UEB2109 on water at
(446, 25, 630) at 148. Preserve the T642 rotations and action order.
Record the first change to Water. The earlier crossing reaches Water
at 178, starts the reverse travel of group 273 at 179 and releases
the channel by 215.

On the first pair call the ordinary simulation kill operation once at
script tick 179 before the next advance. On the second call it once
at 219. Keep the tower, projectiles, wreck and fall-through behavior in
the simulation. Do not set the unit layer, speed, pose, health, random
state or death selection to force a result. Preserve each job ID,
script, seed and recording. The fixed family is `shoreDeath`, with
`sink-648-early-a`, `sink-648-early-p`, `sink-648-late-a` and
`sink-648-late-p`. Compare through tick 520. Mark an event beyond
that limit as unobserved.

## Observations

Compare an ordinary control to a second run with observation only at
each timing. Retain creation, move and kill, actual layer changes,
first disappearance and finish in the common stream. Include calls
before destruction, the initial death controller and the sinking,
impact and wreck callbacks where available. Check the live parent
and child positions before and after the kill and at effect reads.
Include the 7, 19, 23, 25, 44 branch, body and root, death branch,
controller identities, signed clock and phase. Record world XYZ and
WXYZ separately from any engine API returning XYZW. Use screened
local transforms and controller order for a correction. Independent
visuals remain separate.

Count observed random requests without drawing any new value.
Identify which operation first differs and report cutoffs in the
probe. Preserve the actual callback order, including repeated
positions. Report coincident readings separately from the attachment
actually requested. Compare live states, computed and stored checks,
ordered entries, events and end output at both timings. Require probe
neutrality before attributing a gameplay result. Test uninstrumented
sim-127 first. A position difference alone is not a live desync.

## Alternate selection

The initial reference jobs at 179 and 219 both selected group 271.
To check the unobserved second branch, repeat the late pair with the
verified [T638 match seed](2027-01-01-storm-variant.md) of 9828.
Reuse both late scripts byte for byte in family `shoreSeed`, IDs
`sink-648-late-9828-a` and `sink-648-late-9828-p`. Keep the terrain,
controllers and launch settings fixed. This changes the stream of
random values across the whole match. Compare each recording only
against its own input. Report the actual selection even if the other
branch is still unobserved.

## Complete the timing and seed comparison

The late 9828 case also selected 271. The measured early 9821
decision occurs before most of the additional random work in the
two late cases. At that same draw index, seed 9828 predicts the
alternate branch. Check this prediction with the fourth cell of
the timing and seed comparison. Use family `shoreEarlySeed` with
`sink-648-early-9828-a` and `sink-648-early-9828-p`. Retain both
early scripts, change only the registered seed and use a new capture
root. The prediction does not count as selection. Require the
observed choice, loaded action and actual death consumer reads.
