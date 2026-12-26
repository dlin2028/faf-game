# Survey recipe

Create a fresh parent directory. From the project directory run `node spec/reference/fixtures/T06/build-inputs.mjs <parent>/inputs`. Use only the four specified files under the generated final1 subdirectory. The fixed terrain contains land at height 16 above sea level 12, with water south of the test rows. Leave the commander at (8, 8).

| File | SHA-256 |
| --- | --- |
| match.lua | `7d8d320fbc58c62833bce36140a244306402fc7baf1d68dcca9fea96ae625c43` |
| map/creationlab.scmap | `c24808dd66bcfa4acd2e995470c341a4b8bb09722afc1bd3c97f2d40f2be2441` |
| map/creationlab_save.lua | `228ad968880b4ba5055b0b41416525c6270825448912d9acb7ac3cad11fd91dd` |
| map/creationlab_scenario.lua | `376897d909a1d911632a338c5bcd362e163502e85a4a2e0f0f4fca63b827eb56` |

Write the new scenario script to `map/creationlab_script.lua` alongside these map files in a new private directory. Use a copy of the installation's init list with absolute paths and place the test map directory first under `/maps/creationlab`. The only scenario path is `/maps/creationlab/creationlab_scenario.lua`.

Use two rows of five sites in the [declared order](README.md). Index from zero. X starts at 32 with 40 world units per column and Z is 40 or 96. Initialize armies in OnPopulate. After the fifth tick create completed structures, sampling each immediately and after 5, 20 and 50 additional ticks. Record entity ID availability as a boolean. Record GetPositionXYZ, fraction complete, current layer, health, production and consumption, and the X and Z dimensions and offsets of the placement skirt used to select a shared edge. Do not inspect visual data. Count living occupants at the four times. In the control, use the same loop with the list of sites empty. Check both cases with a 75-beat stop.
