# T572 · Damage during a repair pod deployment

Use the T419 XEB0104 replacement pair on flat Actor Lab with FAF
3840, engine 3478e1617c8d20e97d5ec1789c58b70ebf759406, seed
9821, held commanders, UEB1201 and UEL0105. Keep the T419 order
at 80, clear at 100, resume at 140, sampled sites and cap 900.
Use the original station's first living XEA3204 at 110. Keep that
handle throughout. A destroyed handle and a later pod are distinct
lifetimes even if the numeric ID is reused.

Before sampling, deal Normal damage from the second commander at
the victim location. Use the following amounts on consecutive
ticks. Report an absent or dead target separately. Record the
current parent, attached flag, layer, HP and dead flag, then the
immediate result. Observe first destruction and replacement. Do
not set pod health, force selectors, generate extra draws, create
a replacement manually or issue orders to a pod.

| Script tick | Amount | Prior HP | Expected HP | Prior band |
| ---: | ---: | ---: | ---: | ---: |
| 110 | 6 | 50 | 44 | 1 |
| 111 | 12 | 44 | 32 | 0.75 |
| 112 | 13 | 32 | 19 | 0.5 |
| 113 | 12 | 19 | 7 | 0.25 |
| 114 | 8 | 7 | 0 | 0 |

The detached child has 50 maximum HP and takes full Normal damage.
A downward crossing from band 0.75, 0.5 or 0.25 starts a damage
effect. Each group chooses a variant then a numeric slot in 0–7.
Group sizes are 1, then 1 or 3, then 1 or 2. Repeated emitter
requests may share a slot. A direct lethal hit from full health
misses all three bands. Wreck creation is suppressed. AIR is
excluded from the UAL0001 chrono filter. Neither rule excludes
damage while deployed.

Use the ordinary/probe pattern. Forward existing callbacks and
emitter requests without altering arguments, returns or ordering.
Record band, damage and kill callbacks. At each attached emitter
on the retained victim, log the raw argument, body XYZ and WXYZ,
then XYZ and forward in ancestry order at that call. Convert Lua
XYZW only once. Use the measured parents without substituting the
generated hierarchy. For XEA3204 the parents at 0–7 are −1, 0,
0, 0, 2, 1, 3, 4. Slots 5 and 6 include parent 1 or 3. For
these four slots there are no local motion channels. Compose
binary32 XYZ scaled once by 0x3c343958, unscaled WXYZ, parent
world and current body. Keep unsupported arguments unobserved.
An arm sample alone cannot establish a read on either side.

Compare with the installed sim-115 recording by recording. Check
every live state, scheduled and stored check, view, ordered entry,
shared marker, damage and replacement. Reject probe-only faults
or changed ordinary results. Report selected slots separately
from parents and leave other slots open. A measured discrepancy
at a request does not establish a divergence in ordinary play.
