# Header diagnostics in the standalone settings matrix

## First pilot

The first sim-29 pilot requested `matrix-base`, `matrix-ai-techcheat`, `matrix-n1`, `matrix-n8`, `matrix-s12-1`, and `matrix-s22-2` in that order. Five cases passed. The batch exited with status 1. It credited 15 of 17 seats, 880 live states, and 20 checks.

In `matrix-s12-1`, option 12 sets `CheatsEnabled` to the string `"true"`. The server stopped at beat 75. The ordinary replay parser rejected the header with `UNSUPPORTED` at byte 1504, reporting `cheats enabled`. The native reader did not run. The closed recording had 2,663 bytes and SHA-256 `d5256e744fdad84b7e5d21a9f66371e6303a5c09d923205d755c6a6cb0f657cd`. A separate diagnostic read found the flag set to 1, one source selection, 87 unit advances, two checksum reports, and no other command. Keep this failed attempt separate from any later trial.

## First full batch

The first full batch stopped verification of `matrix-s21-1` after the server reached beat 75. The ordinary parser rejected `FafInstantAssist` at byte 99, before the native reader ran. The closed recording had 2,691 bytes and SHA-256 `eb208e650785c7b37fe09f1c2db0f7313c626e3d80cec988dc4d1c640046758f`. Its command stream contained one source selection, 89 unit advances, and two checksum reports.

Option 21 requested the string `"On"`. The native server recorded that option and appended `,InstantAssist` to the five standard revision 3840 fixes. The parser's diagnostic read reported two issues at the scenario offset. Keep this failed batch separate from a fresh complete run. No successful case from this batch can replace a case in the next one.

## Matrix rules

Derive the required header flag from the typed request in the generated matrix. Require flag 0 for the string `"false"` and flag 1 for the string `"true"`. Reject every other type or value. Keep the ordinary parser and all other Atlas modes unchanged.

Derive the required `ScfaSimFixes` from the typed request as well. Require exactly the five [standard fixes](../../../changes/2026-12-26-atlas-trials.md) for `FafInstantAssist` set to the string `"Off"`. Require those same five fixes in order followed by `,InstantAssist` for the string `"On"`. Reject every other type or value.

Preserve the ordinary rejection separately. Require the complete ordered list of `UNSUPPORTED` issues below, including only the rows whose conditions hold.

| Requested setting | Decoded offset | Exact message |
| --- | --- | --- |
| `FafInstantAssist="On"` | Scenario | `FafInstantAssist` |
| `FafInstantAssist="On"` | Scenario | `simulation fixes conflict with producer or version` |
| `CheatsEnabled="true"` | Flag | `cheats enabled` |

Reject any other issue, flag mismatch, option mismatch, or changed match or recording. The recording must still contain only a single selection of source 0, unit advances, and scheduled verification reports. Any cheat, callback, or additional command fails the trial.

This exception covers only the header of a controlled local settings test. A pass still requires successful native playback of the untouched recording, the declared settings and roster, and every [T66 comparison](README.md). A native refusal, missing report, or playback disagreement fails the case. The setting alone establishes no in-game use of a cheat.
