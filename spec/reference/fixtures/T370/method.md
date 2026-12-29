# T370 | Measured controller routes

The ordinary and observed pairs at seed 3840 matched through all six
caps within the reference. They cover 2,646 live states, 57 scheduled
checks and 20,572 ordered entries per side, including views and order.
The reader tail lengths are separate. All three riders had one cargo
at carrier loss. DEL0204 was gone at tick 408. DRL0204 and UAL0106
detached and were present at 429. All three naval units were removed.
Only the three actor-specific ordinary failures requested for follow-up
are detailed in this directory.

For each actor, reads.tsv pins the native original replay, provider and
positive access count by case, together with the screened events and
access digests. routes.tsv enumerates every numeric slot and ancestry,
scaled input factor, signed unscaled XYZ WXYZ rest and both bindings.
The group-numbered input and value files are unequal signed channels.
The three action corrections required by this comparison are exactly
the T363 group 176 root, T364 group 316 root, and T368 group 10 tracks
9 through 12 and 14 through 17. No new model correction was identified.

samples.tsv gives the actual read ordinal, tick, selected slot, random
helper index, body XYZ WXYZ and returned XYZ. The reported clock is
seconds, rate, duration. The calculated phase is binary32 seconds times
the rounded quotient of last key index and duration. stages.tsv compares
the measured XYZ and rotated positive Z for every parent and point
with independently reconstructed locals and world XYZ WXYZ. These are
script observation clocks. Direct clock evaluation sufficed for all
fully reproduced chains, including fractional phases. The observed
forward vector alone cannot establish a unique world orientation.

* UES0201 group 176 gives 107 reads and 113 point observations. At tick
  50 the root Y is 11.769505500793457. In the first read the root and
  slot 16 agree. The aimed slots 17 and 18 do not fully match the
  animation-only reconstruction. Keep their observations, with derived
  transforms for that incomplete chain unassigned.
* XES0102 group 316 gives 78 reads, all 80 points exact. The tick 98
  root Y is 7.1426272392272949 immediately before wreck creation.
* DEL0204 gives five reads, all 23 points exact using the held group 10
  fold at 78 followed by group 8 ADeath02. Every group 8 channel already
  matches. The last read before the ordinary divergence at 261 occurs at
  tick 259 on slot 13 along the same ancestry as T368. Group 9 has no
  positive read in this trial.

Use T366 signed little-endian expansion and relative action composition
for the input and value files. The baseline is sim-92 manifest
b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.
