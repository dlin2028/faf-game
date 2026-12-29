# Keep the first build reproducible

The first combined reconstruction received a brief with `forms/current.txt` set to sim-24. Its [report](REPORT.md) and [output table](sim-24.tsv) remain unchanged. The original assessor stored the writer before adding an explicit edition option. That file's SHA-256 was `314e0977ecfae2b788c15ce56a6b474d3bb1636b279d18d6bfe76b8ba60741f5`.

For later checks support the original three arguments, followed optionally by `--edition sim-24`. With no override take the current design edition declared in the brief. An override must be a canonical `sim-N` label from 24 through the current edition inclusive. Read the selected cumulative table only. Reject traversal, unknown options, trailing arguments, empty values, noncanonical numbers, a missing change table or a change of family counts. Preserve every other input, including the map and paint programs. Apply the same [assembly rules](contract.md), exact staged checks and publication conditions to either selection.

The assessor's [native pair test](native.md) is pinned to sim-24. Only output from that exact design set may be used for it. A change accepted by the independent encoder is different from an independently reviewed design or another native test. Compare the current generated files to the corresponding release manifest separately. Never update an earlier result table in place.

## Select the sim-33 supplement

The [D11 edition](../paint/d11/edition.md) is an explicit exception to
the model range. The independent writer accepts a trailing
`--edition sim-33` on the sim-32 brief with its three extra paint
inputs. It must still select the sim-32 model changes. The desktop
and LAN commands take the edition **before** the mode. Only that
selection needs the [additional table](sim-33-additions.tsv).

Start with the pinned sim-32 generated rows in their original
spelling. Keep their references. Add exactly 19 strictly increasing
lowercase DDS paths under `content/textures`, `content/env` or
`content/units`. Allow ASCII letters, digits, hyphens and underscores
in directory names and filename stems. Keep the desktop's component
rules. Compare paths case insensitively. A file cannot replace an
existing file or directory, or appear below a file. Require canonical
positive decimal byte counts that fit in a JavaScript safe integer,
and 64 lowercase hexadecimal digits for each SHA-256. Reject missing
or modified inputs before admitting a candidate. Use the additions
table as the source reference for the new rows only. Sort by path.
Assign `reproduction-sim-33` to generated entries. Preserve all
external entries and scenarios. Pin the table, complete ledger and
installation manifest separately.

## Trial selection

Accept one optional leading `--edition sim-32` or
`--edition sim-33` on the production package and single-plan
trial commands. With no edition, retain sim-32. Preserve the
Atlas batch command's existing trailing option and add sim-33
for batches 1 through 8 only. Keep the default and both lead
controls on sim-26. Use the [sim-33 production manifest](../paint/d11/edition.json)
only for that selection. Reject unknown, duplicate and misplaced
selectors before any output or native process.

The historical reproduction trial is still pinned to sim-24.
Reject **any** edition flag there, even an explicit sim-32.
A caller must not receive a sim-24 receipt after asking to test
another edition. Qualify a newer standalone pair separately.

## Select the sim-34 bindings

Allow `--edition sim-34` in the same positions as sim-33. Keep
the same defaults and exclusions. Read the sim-34 model changes in
place of sim-32 and keep the three D11 inputs in the brief.
Authenticate [all three replacements](sim-34-changes.tsv) after
checking the complete sim-33 ledger. Use [these build instructions](sim-34.md).

## Select the sim-35 ship

Use the same positions for `--edition sim-35` in the assembler
and installer. Keep all earlier installer tables and apply the
[single ship change](sim-35-changes.tsv) after checking sim-34.
Use the [sim-35 brief](sim-35.md) for generation.

For the shared support, use `--edition sim-36` in both places. Add the
[ship replacement](sim-36-changes.tsv) after verifying sim-35. Use the
[sim-36 brief](sim-36.md#install) for generation.

For the fourth beam use `--edition sim-37`. Verify sim-36 first,
then apply the [ship replacement](sim-37-changes.tsv). See the
[sim-37 installation procedure](sim-37.md#install).

For local weapon and docking frames use `--edition sim-38`. Apply the
[16 changes](sim-38-changes.tsv) after sim-37 and use the
[sim-38 installation procedure](sim-38.md#install).

For sustained fire, cargo, sinking and split pine children use
`--edition sim-39`. Apply [18 changes](sim-39-changes.tsv) after sim-38.
Follow the [sim-39 installation procedure](sim-39.md#install).

For naval volleys, moving weapon supports, sink timing and shuttle
pickup use `--edition sim-40`. Apply [12 changes](sim-40-changes.tsv)
after sim-39. Follow the [sim-40 installation procedure](sim-40.md#install).

For carrier batteries, aircraft torpedo release and the submarine
target use `--edition sim-41`. Apply [five model changes](sim-41-changes.tsv)
after sim-40. Follow the [sim-41 installation procedure](sim-41.md#install).

For commander weapons and gate launches use `--edition sim-42`.
Apply [five model and four walk changes](sim-42-changes.tsv)
after sim-41. Follow the [sim-42 installation procedure](sim-42.md#install).

For submarine weapons and carrier targeting use `--edition sim-43`.
Apply [three replacements and one new action](sim-43-changes.tsv)
after sim-42. Follow the [sim-43 installation procedure](sim-43.md#install).

For torpedo and strategic defense use `--edition sim-44`.
Apply [four model replacements](sim-44-changes.tsv) after sim-43.
Keep its opening action and [verify the installation](sim-44.md#install).

For sustained fire and the other strategic interceptors use `--edition sim-45`.
Apply [ten replacements and two new actions](sim-45-changes.tsv)
after sim-44. Follow the [sim-45 installation procedure](sim-45.md#install).

For walking supports use `--edition sim-46`. Apply [four action
replacements](sim-46-changes.tsv) after sim-45. Keep the same meshes.
Follow the [sim-46 installation procedure](sim-46.md#install).

For walking weapons use `--edition sim-47`. Apply [six models
and nine actions](sim-47-changes.tsv) after sim-46. Keep all
other inputs. Follow the [sim-47 installation procedure](sim-47.md#install).

For support commanders use `--edition sim-48`. Apply [four models
and eight actions](sim-48-changes.tsv) after sim-47. Keep all
other inputs. Follow the [sim-48 installation procedure](sim-48.md#install).

For the heavy walkers use `--edition sim-49`. Apply [two models
and a walk](sim-49-changes.tsv) after sim-48. Keep all other
inputs. Follow the [sim-49 installation procedure](sim-49.md#install).

For the seven mobile guns use `--edition sim-50`. Apply
[31 replacements and one additional action](sim-50-changes.tsv)
after sim-49. Insert `content/units/xsl0304/xsl0304_attack01.sca`
in path order. Keep all other inputs. Follow the
[sim-50 installation procedure](sim-50.md#install).

For the Cybran walkers use `--edition sim-51`. Apply
[seven replacements](sim-51-changes.tsv) after sim-50.
Keep all other inputs. Follow the [sim-51 installation procedure](sim-51.md#install).

For commander movement use `--edition sim-52`. Apply the
[eight replacements](sim-52-changes.tsv) after sim-51 and keep all
other inputs. Follow the [sim-52 installation procedure](sim-52.md#install).

For the experimental walkers use `--edition sim-53`. Apply the
[six replacements](sim-53-changes.tsv) after sim-52. Verify the
models, walks and falls with the [sim-53 installation procedure](sim-53.md#install).

For the scout and passenger tests use `--edition sim-54`.
Apply [five replacements and a new fold](sim-54-changes.tsv)
after sim-53. Follow the [sim-54 installation procedure](sim-54.md#install).

For the twelve further passenger recordings use `--edition sim-55`.
Apply [eleven replacements and eight new folds](sim-55-changes.tsv)
after sim-54. Follow the [sim-55 installation procedure](sim-55.md#install).

For the ten moving passengers use `--edition sim-56`. Apply
[seven replacements and seventeen additions](sim-56-changes.tsv)
after sim-55. Follow the [sim-56 installation procedure](sim-56.md#install).

For the UEA0104 bay apply [two replacements](sim-57-changes.tsv)
after sim-56. Follow the [sim-57 installation procedure](sim-57.md#install).

For the six further aircraft apply [five replacements](sim-58-changes.tsv)
after sim-57. Follow the [sim-58 installation procedure](sim-58.md#install).

For the UEL0208 socket and build arm apply [three replacements](sim-59-changes.tsv)
after sim-58. Follow the [sim-59 installation procedure](sim-59.md#install).

For the UEL0301 walk apply [one replacement](sim-60-changes.tsv)
after sim-59. Follow the [sim-60 installation procedure](sim-60.md#install).

For the URL0107 supports apply [three replacements](sim-61-changes.tsv)
after sim-60. Follow the [sim-61 installation procedure](sim-61.md#install).

For the UAL0303 supports apply [three replacements](sim-62-changes.tsv)
after sim-61. Follow the [sim-62 installation procedure](sim-62.md#install).

For the URL0001 turn apply [one replacement](sim-63-changes.tsv)
after sim-62. Follow the [sim-63 installation procedure](sim-63.md#install).

For XRL0403 support apply [one replacement](sim-64-changes.tsv)
after sim-63. Follow the [sim-64 installation procedure](sim-64.md#install).

For XSL0401 turning fire apply [one replacement](sim-65-changes.tsv)
after sim-64. Follow the [sim-65 installation procedure](sim-65.md#install).

For the UEL0106 lift apply [one replacement](sim-66-changes.tsv)
after sim-65. Follow the [sim-66 installation procedure](sim-66.md#install).

For passenger travel apply [nine replacements](sim-67-changes.tsv)
after sim-66. Follow the [sim-67 installation procedure](sim-67.md#install).

For the URL0402 fall apply [one replacement](sim-68-changes.tsv)
after sim-67. Follow the [sim-68 installation procedure](sim-68.md#install).

For ground anti-air apply [seven replacements](sim-69-changes.tsv)
after sim-68. Follow the [sim-69 installation procedure](sim-69.md#install).

For the nine ground and naval batteries apply [thirteen changes](sim-70-changes.tsv)
after sim-69. Eleven replace existing files. The torpedo mesh
and the UEB2401 opening are additions. Follow the [sim-70
installation procedure](sim-70.md#install).

For URS0201 apply the [two changes](sim-71-changes.tsv)
after sim-70. Replace the model and the deployment action.
Follow the [sim-71 installation procedure](sim-71.md#install).

For [V2 movement](../v2/README.md) apply the [four changed walks](sim-72-changes.tsv)
after sim-71. Keep the models and the registration order.
Follow the [sim-72 installation procedure](sim-72.md#install).

For [sim-73](sim-73.md#install) apply the [two model changes](sim-73-changes.tsv)
after sim-72. Keep the actions and registration order.

For [sim-74](sim-74.md#install) apply the [thirteen action changes](sim-74-changes.tsv)
after sim-73. Keep the model files and registration order.

For [sim-75](sim-75.md#install) apply the [ten changes](sim-75-changes.tsv)
after sim-74. Replace two walks and eight detail-zero models.

For [sim-76](sim-76.md#install) apply the [33 changes](sim-76-changes.tsv)
after sim-75. Replace two detail-zero models and 31 actions.

For [sim-77](sim-77.md#install) apply the [12 changes](sim-77-changes.tsv)
after sim-76. Replace four models and an opening. Add seven actions.

For [sim-78](sim-78.md#install) apply the [30 changes](sim-78-changes.tsv)
after sim-77. Replace nine group and 21 child models.

For [sim-79](sim-79.md#install) apply the [68 changes](sim-79-changes.tsv)
after sim-78. Replace 31 group and 37 individual models.

For [sim-80](sim-80.md#install) apply the [12 changes](sim-80-changes.tsv)
after sim-79. Replace seven models and add five actions.

For [sim-81](sim-81.md#install) apply the [12 changes](sim-81-changes.tsv)
after sim-80. Replace nine models and one opening. Add two openings.

For [sim-82](sim-82.md#install) apply the [16 changes](sim-82-changes.tsv)
after sim-81. Replace 16 models. File counts remain unchanged.

For [sim-83](sim-83.md#install) apply the [16 changes](sim-83-changes.tsv)
after sim-82. Replace 14 models and add two actions.

For [sim-84](sim-84.md#install) apply the [26 changes](sim-84-changes.tsv)
after sim-83. Replace 23 models and add three actions.

For [sim-85](sim-85.md#install) apply the [34 changes](sim-85-changes.tsv)
after sim-84. Replace 27 models and six actions. Add one action.

For [sim-86](sim-86.md#install) apply the [12 changes](sim-86-changes.tsv)
after sim-85. Replace eleven models and one action.

For [sim-87](sim-87.md#install) apply the [30 changes](sim-87-changes.tsv)
after sim-86. Replace 13 models and nine actions. Add eight actions.

For [sim-88](sim-88.md#install) apply the [72 changes](sim-88-changes.tsv)
after sim-87. Replace 44 models and 28 existing actions. Keep all paths.

For [sim-89](sim-89.md#install) apply the [83 changes](sim-89-changes.tsv)
after sim-88. Replace 72 models and 11 existing actions. Keep all paths.

For [sim-90](sim-90.md#install) apply the [112 changes](sim-90-changes.tsv)
after sim-89. Replace 46 models and 66 existing actions. Keep all paths.

For [sim-91](sim-91.md#install) apply the [170 changes](sim-91-changes.tsv)
after sim-90. Replace 101 models and 69 existing actions. Keep all paths.

For [sim-92](sim-92.md#install) apply the [28 changes](sim-92-changes.tsv)
after sim-91. Replace eight models and 19 existing actions. Add the
XEL0209 fold action identified by T355.

For [sim-93](sim-93.md#install) apply the [60 changes](sim-93-changes.tsv)
after sim-92. Replace 15 models and 39 existing actions. Add the
six observed actions identified by T375.
