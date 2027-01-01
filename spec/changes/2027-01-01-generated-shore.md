# T642 · Test the rear torpedo point on generated terrain

Extend [T640](2027-01-01-rear-torpedo.md) to the pinned, separately
named [Syrtis diagnostic](2027-01-01-storm-replacement.md). Retain
the generator's terrain, props, water and save, the scenario and
match SHA-256 values for seed 9821, mount order and two held commanders.
This is a test of terrain interaction, outside ordinary lobby play.

Pick an unobstructed shore within AREA_1 where a land URS0201 can
walk directly into deep water and UEB2109 can fire on it. Prefer a
crossing along a cardinal axis near the T640 distances. Use measured
terrain and water heights. Keep the factions, armament, automatic
orders, entity creation order and movement command. Match the T640
timing relative to water entry where possible. Only vary the starting
coordinates, goal, facings, tower location and placement tick. Record
them and the actual layer transition before drawing a conclusion.

Use IDs `rear-642-a` and `rear-642-p` for the final pair. Preserve the
two script modes and compare every state, check, stored report, view,
ordered entry and shared marker. Test for observer interference. Measure
the target and rear launch as in T640 including fractional time, XYZ,
WXYZ and velocity at the call. Preserve front launches as controls. A
reading at rest, a shot outside the moving interval or a matched body
alone cannot demonstrate coverage. If no shot reads the moving branch,
report that gap explicitly.

Compare installed sim-125 and sim-126 without layers on the same
recordings. Require exact inputs, loaded action and model, events in
callback order and agreement through the cap. Separate tail output,
missing reports and unresolved outcomes. Limit this trial to the
selected shore and script. It cannot establish all terrain coverage.
