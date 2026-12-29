# T367 supplement | S10 state 12777

The 21-channel AFoldUp intervention passes 12755. At 12777 URB2204
weapon 0 has locked URA0401 001000d9 at target index 1. The target
list is ordered 0,30,31,32,27,26,25. The six nonroot targets have
incorrect rests, identical parent 0 and no group 198 track. Correct
their signed rests without changing order, selectors or the held action.
See targets.tsv. target-stages.tsv reproduces each previous and current
local on the original and weapon-only arms exactly. The target world
XYZ at index 1 on the previous state is 43d3b622 423b6f25 440c033f
versus 43d22326 4232393f 440b655e. Use T360 for the linked attacker,
angles and outcomes. target-generated.tsv verifies the generated model
only changed these six transforms. Combined ordinary replay comparison
matched all 14,744 states and 295 checks. Other explicitly demonstrated
owners can reuse this same model correction.
