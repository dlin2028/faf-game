# T474 passive URB3103

The two independent recordings use the fixed T469 cell (184, 16, 84), scenario seed 9821, flat field and cap 240. The reference scripts agree on 241 states and views, 5 checks, 1,620 ordered entries and all three shared events. Both have a live entity row for the actor on every state 5 through 240. No injuries, kill calls, wreckage events, missing-mesh errors or extra faults occurred. One known startup warning per process is counted separately. The earlier death trial remains blocked.

Both readers loaded URL0101 LOD0 and AAgro from units.scd once each. The model has 16 slots. URB3103 and URL0101 share it. Only URB3103 declares group 230. Track index 0 matches URL0101, slot 0, parent -1. The actor body is the only ancestor. The signed four-second action repeats its root key for all 121 frames. The scaled rest and applied delta are distinct even though the key equals the unscaled rest. Preserve IEEE 754 binary32 rounding when applying the V2 local delta.

The observer reports 234 live samples from 5 through 238 with health 1. The initial forward Y is b43504f2. Every remaining sample has b43504f0 after the delta. All observed XYZ and forward values match the evaluated recipe. The signed local and world WXYZ columns are calculated. The root rotation, mask, and open-clock phase have no independent direct observation. The constant input gives the same result at integer and fractional phases.

All 233 active-controller position and direction samples match the prior T469 trajectories. Both actors were alive for 24 of these comparisons at ticks 6 through 29. Ticks 30 through 238 compare only the continued controller output on the old, dead actor. The new actor remained alive. The sampled zero-damage results do not clear the earlier wreckage failure.
