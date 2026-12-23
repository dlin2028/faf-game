# High Plain interoperability target

## Acceptance

Play a large ground and air battle between two teams of eight on a 2048 by 2048 field. Each army has its own command unit, production, economy and orders. AI players must expand, spend resources, build armies, move and fight. A combat result requires destruction of the opposing command force. Record losses, production and the outcome. A timer, surrender script, idle units or two forced moves do not demonstrate this.

The test has two live scfa-re processes. Use two human command sources with 14 AI armies, one human with an automated opponent and 14 AI armies, or automate both sources. Both simulations must compute AI decisions and battles locally from the same match inputs. Human orders must reach the other simulation through normal game commands. A shared simulation server, a capture fed to the other player, or a scripted winner would invalidate the test.

West starts from its installed `bin/SupComDataPath.lua` without edits, profile replacement, game mods, or additional game hooks. East loads only independent data and the common scenario. An installed archive, installation path or call to West to supply missing game data on East fails this test. Verify file isolation during the game and on replay.

Both players can add the same original custom map through the engine's map search path. Limit this mount to `/maps/highplain`. The scenario may define battle objectives, production, AI and special events. It may not replace startup scripts or alter checks. Document any headless engine integration separately. A successful match tests this scenario and the precise builds used. It does not establish that other maps, AI packs or applications work.

## Scenario

Use an ordinary 16-slot FFA configuration. Odd positions play on team 2 in the west, even positions on team 3 in the east. Each pair occupies a band centered at z = 128 + 256 × pair, indexed from zero. Front starts use x = 560 and rear starts x = 288. Reflect across x = 1024 for the east. Place mass and energy resources in home areas and along accessible expansion routes. Give each team equal access to the center. Use original terrain, art, labels and controls.

The map generator writes `highplain.scmap`, `highplain_scenario.lua`, `highplain_save.lua`, a preview and matching data for the browser and simulation. The simulation reads `HighPlain.starts` with army, team and position, and `HighPlain.resources` with resource type and position. Positions use x, y, z in world units.

## Interoperability evidence

The engine rejected 16 slots for every multiplayer directory in the local map set. A 16-entry launch using one local player and 15 computer seats reported `StartSpots` on 54 maps. The same driver could load eight armies on two of six sampled maps. The new map supplies the missing starts.

A separate stock rules observation reported 3,778 ordered registration records. The engine uses the reflected identity and parameters of the complete ordered catalog even before combat. Record the minimum typed fields needed to produce equivalent public engine registrations. Keep original files, captures, builds and raw traces private. Use no source text, game artwork, models or audio from the reference. Keep observational tools separate from the independent implementation. Review any necessary protocol strings before publication.

Require native per-beat checks from beat zero through game over, both command recordings, two successful replays, matching results, and zero desync reports. Check live command effects, unit growth and casualties on each side. Record divergences, engine errors and timeouts as failures. Keep a deliberate mismatch test to show the verifier rejects unequal peers.

[Source boundaries and US and California review](independence.md) apply throughout.
