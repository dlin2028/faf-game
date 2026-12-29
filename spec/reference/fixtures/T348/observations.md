# T348 | Observed beach crossings

Both scripts loaded the pinned beach. The ordinary and measured jobs
agree through state 365 in all 29 common rows, 366 states, eight checks,
366 views and 4,638 ordered entries. Empty-profile startup warnings
were the only reported faults. Readers returned reference-clean.

Each actor produced 359 complete body samples. All four moved from Land
to Water and then back to Land. transitions.tsv separates four script
times. firstDepth is the first terrain below surface on the outbound
leg or terrain at least surface on the return leg. firstSample is
the first reported body layer of the new type. callback is the actual
OnLayerChange tick, with new layer then old. firstTogether is the first
body sample satisfying both the depth and layer conditions. Exact body
XYZ, WXYZ, terrain and surface at firstTogether follow. For both
engineers on return, callback tick 260 precedes measured Land at 261
and dry depth at 262. Do not require these markers to be synchronous.

Both engineers still reported Moving at stop 325. Their final rests
began at 332. XEL0209 and UEL0203 had arrived earlier. The probe
reports no foot contacts, exposed animation clock or terrain-type
change. Use crossings-beach-p/events.tsv for the ordered attachment
XYZ and forward paths. They do not establish roll. Keep the steep
shore refusal in T347 as a separate control.
