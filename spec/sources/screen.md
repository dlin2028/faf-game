# High Plain browser

I authored `web/highplain/index.html`, `web/highplain/field.css` and `web/highplain/field.js`. The page uses local Canvas, inline SVG symbols, system fonts and relative URLs. It needs no packages. I drew the HUD, vehicles, buildings, markers and effects for this page. The page loads the scenario's generated High Plain terrain. The simulation supplies the units, economy, combat and result.

## Local inputs

These paths are relative to the workspace root. SHA-256 identifies the spec revision I read.

| Path | Use | SHA-256 |
| --- | --- | --- |
| `faf-game/spec/field.md` | Role codes, scenario rules and commands | `543fc64505357a5ea1d6eb89f78f8b4b87136c6062b1a989d1057b8b2d3b545b` |
| `faf-game/spec/field-feed.md` | Seat state and order JSON | `832ecac40f9995dc20b1e6e89a197f5139e4099b70b547bdaf00b1849d8ae8c9` |
| `faf-game/spec/highplain.md` | Terrain, starts and match modes | `252aeea669be24d0f1871f653fe1338397dd9acd25be7578f0357dedb0457ea9` |

I followed `faf-game/spec/independence.md` for source separation and the assigned Poteto Mode worker instructions for process. I did not consult the installed game, the old project, repository history or online material.

* `.audit/interop/battlemap/.local/maps/highplain/highplain.png` and `highplain.json` supplied the preview, coordinates, starts and deposits.
* `.audit/interop/battle/warfare/mission/highplain_script.lua`, `highplain_industry.lua` and `highplain_orders.lua` supplied the role ordering, placement distances, opening formation, queue limits, training times and tier rules. The mission owner confirmed op 5 options 17 and 18. The geometry owner supplied ranges and sight by role. The fog overlay shows ordinary ground sight. The feed controls actual visibility.
* `faf-game/tools/fieldlog.py` and `faf-game/tools/war.py` supplied the frame lengths, redaction rules, request validation and private seat routes. I checked the generator path in `faf-game/tools/highplain.py` for map output names.

## Tests

I wrote the private `.audit/interop/screen/check.mjs` browser check and `design.md`. Run `node --check web/highplain/field.js` and `node check.mjs` in that directory with Node 26 and Chrome. The check uses an isolated headless profile, the generated map, a loopback HTTP server and synthetic field-feed records. The `CHROME` environment variable overrides the local macOS browser executable.

The check exercises both seats, all nine operations, ID zero, selection, control groups, targeting, construction, tech upgrades, queues, visibility, error handling, telemetry, spectator controls and the result screen. I inspected the screenshots and saved them beside `check.log`. The browser check shows what the client sends and draws. It cannot demonstrate real engine execution, replay agreement or installed-game compatibility.
