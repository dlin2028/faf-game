# T66 · Standalone settings and AI coverage

The 229 [T04 trials](../T04/runs.tsv) test the engine on private reference terrain. They do not establish standalone coverage. Create new matches from the [typed settings](../T01/settings.json) and [Atlas catalog](../../../atlas/catalog.tsv) only. The evidence must account for every individual choice and AI start independently of the stock control. None of the new matches is expected to have a reference state or recording identity.

## Plan

The first edition under test is the [sim-29](../../../forms/sim-29/edition.json) installation. Use the complete manifest and [T52 tools](../../../reproduction/pins.json). The operation is `node tools/atlas-trials.mjs --matrix INSTALLATION NEW_DIRECTORY MANIFEST_SHA256 [case ...]`. Use the existing Atlas runner's isolated local child profiles, checked tool copies and two workers. Each attempt has a new directory. Select a subset only by exact, unique case names generated below. Without a selection, run the entire matrix. Preserve the full list of requested cases before the first launch. Reject unknown names, duplicates, a malformed plan and selecting a mode by an extra argument. Keep the original short Atlas tests and the ordinary two-player minimum unchanged.

Use seed 9821, native speed 10 and default local command lead. Use Lichen Court (A12) for two-player tests except the player-count cases. Use Kestrel Reach (A01) for player-count cases. Always fill the first seats in declared order. Players are AI, named Test1 onwards with the native matching army, start, color and army color. Teams alternate 2 and 3. All settings use the typed defaults unless overridden below. Preserve booleans, strings and numeric strings exactly. Stop at beat 75 on the short cases and 575 on the AI cases. The extra interval after the original 52 or 550 allows the reader to report the last scheduled sample before the cutoff. Compare the full extended interval. No unobserved initial state, synthetic outcome or missing report is credited as a success.

| Order | Keys | Players and options |
| ---: | --- | --- |
| 1 | matrix-base | Factions 1 and 2 with easy and adaptive. |
| 2 | matrix-ai-P | P ranges over the twelve AI keys in settings order. Faction 1 plus zero-based index modulo 4 against the next cyclic faction. P against adaptive. Use the AI limit. |
| 3 | matrix-nN | N from 1 through 8. Factions cycle 1 to 4. Every opponent is medium. For one player only, set Victory to sandbox. This isolated control has no opponent. |
| 4 | matrix-sI-J | In zero-based settings and choice order, replace just option I with its choice J. Skip the default. Use the baseline players. |
| 5 | matrix-cross-P-F | In AI order and increasing faction F, add the other three starts for each P. Use P against adaptive with the next cyclic faction. Use the AI limit. |

There are 33 keys, 241 choices including defaults and 208 non-default trials. The first 229 cases reproduce T04 setup identities except for the selected map and observation interval. Test that relation separately by label against the screened T04 records. The 36 additional cases complete all 48 personality and first-faction pairs. The 265 cases occupy 550 seats and require 44,140 live states and 1,010 scheduled checks. The default and first AI case share match bytes but have distinct durations. Keep both.

## Acceptance

Use the [Atlas proof requirements](../../../atlas/trials/README.md) and the following stronger coverage conditions. Require startup, cap and no result. Check the full requested roster, initial army order, chosen AI archetypes on both sides, map path, scenario and setting types, seed, declared AI and faction, match and closed file digests, original tool pins and exact environment. Preserve actual engine warnings and failures separately. Read each native recording on the same provider with focus −1. Require only the selected independent field, positive commander model reads and the unchanged registry of 5,334 entries. No access to a game installation, original data or network is required.

Require complete unit advances, every consecutive state and every scheduled 50-beat check including zero, and one corresponding recorded report from the server in order per check. Compare each value even if the native reader skipped it. Check lag in 0 through 127 advances and a zero-beat report before any advance. Compare the whole live interval with the reader. Keep the extra shutdown rows separate. Record a failure by case if any condition fails. Preserve the original protocol when investigating failures. The full matrix passes only if every case does.

This is an initialization and bounded playback study. It does not independently change every option in live play, prove that the server honors the strategic consequences of every setting, cover every combination, establish equivalence to an ordinary FAF 3840 installation or establish the outcome of a complete game.
