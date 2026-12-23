# Installed commander skirmish

This optional integration requires a licensed local installation for **each** participant.
Both must use the same installed map, game catalog, simulation, scripts and rules.
This is a test of player control and transport with a real catalog. It cannot establish independent data compatibility.
The standalone profile must continue to have no such dependency. Never silently use a local installation.

Use SCMP_001 and two human command sources with seed 436, fixed spots, unit cap 500, demoralization victory.
Choose distinct teams, factions 1 and 2 and the same ownership as Switchyard.
Use separate init profiles with explicit installation paths. Stage the new language preference and only the
headless texture fix on each side. No custom catalog, fake categories, map, rules or scoring.
Allow an explicit alternative init for research. Never write to the installation.

Each pilot can order its own commander to any interior point in the 1024 by 1024 arena.
Use the live engine command API. The original Switchyard seat must still reject moves outside its yard.
An automatic pilot sends the starting commander to engage near the middle, at X 506 for West
or 511 for East, Z 442. Weapons are run by the simulation. Human pilots can give and replace
moves by coordinate. Display only the local observation stream and keep private input on the machine.

Require both perspectives, nonempty two-way native traffic, a confirmed native move by each automatic pilot,
zero native desyncs and a natural native game-over. Reject faults and timeouts.
In the installed game the terminal game-over packet can arrive without a UI GameEnded message.
Capture and replay both recordings, require all four streams to match exactly from beat zero through the
terminal packet. Report the last beat and observations. Do not infer a winner from a unit disappearing.
Keep all local profiles, builds and captures private.

As a second fixture, add one installed adaptive AI ally to each team at spots 3 and 4.
Run both AIs in the simulation. Verify four armies loaded and confirm activity using
observations or a replay with the corresponding focus. A short run with no mismatches
supports a startup claim only. Validate complete matches separately.

Test a replacement map startup on East. Let the installed simulation supply its scenario utilities.
Initialize the participating armies exactly once from their assigned start locations at population time.
There are no extra units, cinematic events, orders or effects to add at start. Keep West on the installed
map script. Check both disk traces and replays, including the physical path of the map script.

For two-player co-op use team 2 against one installed adaptive AI on team 3, faction 1,
start spot 3. Keep the same allied game settings. In the automated test, both players send
a commander to the bot's fixed starting area, X 716 and 719 respectively, Z 860.
Confirm the AI produces units from its own replay perspective. Require game-over and
both replays under the same rules as the two-player test.
