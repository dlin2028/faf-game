# T308 | Construction, industry and radar

Use T113 flat, seed 9821 and cap 720. Each pair has an ordinary and a
diagnostic run. Keep orders, economy, intel and actors together in one
execution. Compare only the stop order across the two pairs.

T306 build-options.tsv attributes all three selected edges to T05.
The T06 final3 CanBuild results for these edges are positive at both
tick 5 and tick 9. Neither proves that orders will execute. Measure
native execution, products, progress and subsequent state. T306
behaviors.tsv gives build time 125 for URB1101 at rate 5, 60 for
URL0101 at rate 20 and 780 for URB3201 at rate 13. These are planning
inputs. The radar radii to check are 116 and 200.

At script tick 5 place army 1 support power URB1201 at XZ (56,104),
URL0105 at (120,128), URB0101 at (88,120) and URB3101 at (64,72).
Place two stationary army 2 UEL0101 contacts at (130,72) and
(220,72). Initialize at Y=16, identity orientation and hold fire.
At 10 issue URL0105 construction at (124,128), URB0101 factory production
of one URL0101, and URB3101 upgrade to URB3201. Keep this order.
Only the stop variant issues a stop to the original radar at tick 140.
Mark every issued input. Both modes log project fractions and live
identifiers at ticks 100, 139, 150, 280 and 590 and a complete army 1
census at 717 before the end at 719. T113 dry ground ends before Z 144.
Keep the radar line at Z 72 so the contacts stay on land.

The diagnostic run observes stored resources, income and use, intel
enablement and radius, both contacts from army 1, and live work,
completion, health, focus and parent identifiers in the same sample.
Sample body XYZ and WXYZ plus slot world XYZ and direction. Follow
V2.2 URL0105 build slot 3 under 0, URB0101 factory attachment 64 and
build emissions 65 and 68 with all parents, URB3101 and URB3201 dish 8
through 0, 1, 3. Sample more densely during production, branch change
and expected completion. Compare the paired states, checks, views
and ordered entries through the cap. Report which operations executed,
including interrupted upgrades and any missed observations.

## Clearing the upgrade queue

The stop variant continued the upgrade in the reference. Keep that pair
unchanged. A separate pair uses clear=true instead of cancel=true.
At tick 140 issue IssueClearCommands to the radar alone and mark clear
with its entity ID. Keep all other inputs and observations the same.
Check for loss of the old radar's focus and upgrading flag, removal of
the unfinished radar, and a continuing radius of 116. Treat the command
as an attempted interruption until those observations are established.
