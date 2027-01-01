# T680 · Support commander fold observations

[T679](2027-01-01-support-assignment.md) matched all 762 states and
16 stored checks on sim-129. Both weapons aimed at Head 9 after a
direct clock reset. The head position agreed at assignment and firing.
The head direction differed at all 324 polls and its XYZ differed at
55, 70 and 235. Both position and direction differed for each of six
lower joints on those 324 polls. Treat these as discrepancies in
measured gameplay transforms. No shot or damage discrepancy was found.

## Candidate checks

Keep the rider body, original target order, clock, controller order,
transport, command streams and every other input fixed. Apply only
screened local simulation data to the existing generated UEL0301
fold action. Keep simulated root 0 and torso 3 and their existing
tracks 0 and 7. Check all nine rest transforms, parents and scale
0x3e2e147b. Compare every proposed channel over the 51 samples of
group 160, duration 0x3fd55555 seconds. Use little-endian float32
XYZ and WXYZ to compute each channel digest. Never substitute a
world coordinate or a forced slot.

First append only slot 9 under 3 as the last track. Then test it with
the six replacements at slots 1, 2, 4, 5, 11 and 12 in existing
track positions 1 through 6. The numeric-only slots 1, 2, 4 and 5 use
the generated names Lug1, Lug2, Lug4 and Lug5. No new named selector
is declared. Leave all other channels at their
current indexes. Check binding order and unchanged tracks separately.
Reject missing or duplicated slots, altered local values, mismatched
prior bindings, changed duration and any unrelated action change.

Use the same two T679 recordings for both comparisons. Expect
the head-only control to recover the 324 head readings and preserve
the other 1,944 differences. Require the combined correction to
match all 8,047 markers, the live streams, actual aim, all six births
and all damage observations. Compare consumed states independently
of shutdown output. A successful control demonstrates the cause of
an observed transform difference only. Add no timing variations to
the assignment experiment after the observed aim already matches.
