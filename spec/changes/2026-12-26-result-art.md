# Multiplayer status and defeat art

The [host](../reference/fixtures/D09/seat1.tsv) and [guest](../reference/fixtures/D09/seat2.tsv) loaded the same ten additional textures during the [D09 match](../reference/fixtures/D09/README.md). Each addition has one DXT5 level. The [header measurements](../reference/fixtures/D09/textures-extra.tsv) supply the full dimensions, including the border. Keep the inventory through D08 and all existing paint routines intact.

## New paths

Use these exact paths with the extension `.dds`. Reject any other D09 path, role or image layout. The three grouped rows list each permitted substitution for `*`. Draw the replacements with the independent provider's palette and shapes. The only measured inputs are virtual names, access records and header fields.

| Path before the extension | Variants | Pixels |
| --- | --- | --- |
| `/textures/ui/common/dialogs/time-units-tabs/panel-tracking_bmp_*` | `l`, `r` | 24 × 44 |
| `/textures/ui/common/dialogs/time-units-tabs/panel-tracking_bmp_*` | `m` | 4 × 44 |
| `/textures/ui/common/dialogs/time-units-tabs/energy_bmp` | Single file | 12 × 24 |
| `/textures/ui/common/game/unit-over/icon-skull_bmp` | Single file | 24 × 24 |
| `/textures/ui/uef/game/mfd_btn/ping-*_btn_dis` | `alert`, `attack`, `marker`, `move` | 44 × 32 |
| `/env/common/splats/scorch_006_albedo` | Single file | 128 × 128 |

## Appearance

The [one-pixel bitmap crop](../reference/textures.md#bitmap-dimensions-and-atlas-allocation) leaves only two visible columns in the tracking panel's center strip. Run the top and bottom rules across all three pieces. Keep the text area dark, with no side borders inside either join. Confine bright end details to the outer edges.

Give the energy bolt an amber face and a dark outline. Use the height of the narrow canvas. The defeat marker has a pale skull with dark sockets and a separated jaw against a transparent surround. Preserve the existing ping symbols and their button silhouettes in subdued colors. Use the provider's seeded scorch painter for the ground mark.

## Checks

Run `node --test tests/result-art.test.mjs tests/lobby-art.test.mjs`. Compare the new rows against both traces, check the header fields and decode the DDS blocks. Check the cropped panel joins, icon silhouettes, ping states and scorch transparency. The generated files alone cannot verify placement during a live match. Repeat the private two-seat match through the result and check both clients for unresolved paths.
