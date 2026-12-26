# Isolate the effect of a shared edge

The corrected [survey](survey.md) observes energy output 500 from UEB1201 and 2,500 from UEB1301. UEB4202 requests 200 energy, UEB1103 produces 2 mass and requests 2 energy. UEB0101 is idle on creation but requests 20 energy and 4 mass by beat 55. Consumption can change when the AI gives a command. Record rates as observed, without assuming the factory has the same order in every test.

Label the test sites from 1 through 8. Index from zero for placement. Start each A at (30.5, 34.5), plus 56 per column in X and 56 per row in Z with four columns. All B occupants have the same Z as A and a greater X. The offset in the table is the sum of the two measured placement half-widths. Use half-integer centers to place these odd-footprint structures on the placement grid. In the gap control add 2 to that offset. The contact test is the engine's GetSkirtRect followed by OverlapsWith. Confirm dimensions from functional footprint values where available. Keep apparent placement separate from a proven callback or rate effect.

| Site | A | B | A width | B width | X offset | Purpose |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| 1 | UEB1201 | UEB4202 | 6 | 6 | 6 | Defense demand |
| 2 | UEB1301 | UEB4202 | 8 | 6 | 7 | Larger producer |
| 3 | UEB1201 | UEB0101 | 6 | 8 | 7 | Factory demand |
| 4 | UEB1201 | UEB1105 | 6 | 2 | 4 | Generator output |
| 5 | UEB1301 | UEB1105 | 8 | 2 | 5 | Larger generator output |
| 6 | UEB1103 | UEB1106 | 2 | 2 | 2 | Extractor output |
| 7 | UEB1201 | UEB1201 | 6 | 6 | 6 | Two producers |
| 8 | UEB1101 | UEB1103 | 2 | 2 | 2 | Small producer and consumer |

Run one A-only control and one B-only control with B in its touching position. Run the pair commands in the order A then B, then in the order B then A, for each spacing. Use the same map and configuration. At beat 5 create occupants in site order. Sample at 5, 15, 30 and 44. At 45 destroy the occupant that arrived second at each site. Retain B in the B-only control and A in the A-only control. Sample at 45, 55 and 75. Use a 90-beat stop. Record short life, automatic destruction and position errors as failures. Preserve the phases of any logged failure, including those outside all marked intervals. The measured rates apply only to these cases.

Write the [shared prelude](sample.lua), a local mode string in double quotes with value `a`, `b`, `ab0`, `ba0`, `ab2` or `ba2`, then [the pair code](pairs.lua). Use one LF at each fragment boundary. In the placement labels use a site number followed by a or b. In any one-site repeat select only the specified index, retaining all coordinates and labels. Repeat a case with an empty pair list if a failure needs a separate no-structure control.
