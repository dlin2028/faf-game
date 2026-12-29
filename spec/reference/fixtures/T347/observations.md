# T347 | Reference observations

The three generated pairs in pins.tsv use the previously specified
drivers. Each pair agrees in all 29 shared events, 301 states, seven
checks and 301 views through completed state 300. Each watch pair
agrees in 4,413 ordered entries and the shore pair in 3,819. No
script fault appeared beyond the known empty-profile startup warning.
A forced stop at the cap was used.

Each subject's diagnostic events.tsv records body XYZ, WXYZ, layer,
motion, local terrain and surface, observed clock seconds, rate and
duration, world bounds and exact world XYZ and direction per slot.
Contact records have local XYZ as described in method.md. Slot roll
is unobserved. The 227 flat and 222 slope contacts cover all 12
watched selectors. All are OnAnimCollision. Highest recorded local
Y is 0.09859085083007812 on flat and 0.09978553652763367 on slope.
There were no surface collision or terrain-type callbacks. The field
terrain type is uniform.

All four walkers crossed X 48, on ticks 37, 41, 48 and 38 in driver
order on both fields. The slope produced higher terrain readings
for each while flat remained at 16. At script 244 only URL0402 was
still marked moving. It settled at 255. The other three had arrived
by then. In observed.tsv finalRest is the earliest uninterrupted
constant XYZ suffix after the replacement with Moving false.

The steep-shore experiment is negative. In driver order maximum Z
values were 142.63555908203125, 142.52606201171875, 142.46070861816406,
142.46070861816406. All four remained in Land with terrain 16. The
reported Y 12 water surface applies beyond the ledge, never reached.
The actors reversed. At stop tick 258 XEL0209 and both engineers
were moving. No stop target was credited as terrain transition.
Retain the case when adding the T348 beach variant.
