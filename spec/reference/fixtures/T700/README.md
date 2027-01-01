# T700 · Seraphim release interventions

The [sim-130 control](../T699/README.md) first differs on slot 3
at tick 37. The [5,244 unequal observations](../T699/first.tsv)
include 4,978 points, 254 aim samples, two declared origins and
ten actual effect calls. None changed the live state in these cases.

Apply the [three variants](../../../changes/2027-01-01-seraphim-controls.md)
in order. Validate the [source identities](source.tsv) and
[bindings](inputs.tsv) before reading [exact local values](values.tsv).
Each component is either a constant or one word per key. Read eight
hex digits as one binary32 word. To verify a control hash, interleave
XYZ then WXYZ at each key and write each word little-endian.

| Variant | Unequal observations | Remaining consumer differences |
| --- | ---: | --- |
| Installed | 5,244 | Builder, exhausts and feet |
| Arm | 3,940 | Legs and both exhausts |
| Landing | 984 | Only the feet at slots 10 and 11 |
| Full | 0 | None in the two sampled sequences |

The [generated file pins](layers.tsv) identify only the two actions.
All sixteen [reads](../T699/arms.tsv) retain the same live states,
checks and ordered entries. The four full reads reproduce the complete
marker streams. The private layers establish the effect of the
controls. They supply no verification of an installed successor.
