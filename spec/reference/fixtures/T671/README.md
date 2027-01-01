# T671 · Isolating the passenger controls

Apply [this procedure](../../../changes/2027-01-01-other-landing-controls.md)
to the same sim-128 installation and [recordings](../T670/reference.tsv)
including the [assignment cases](../T672/reference.tsv). Use
[the slot operations](inputs.tsv) and [screened local transforms](values.tsv)
before controllers. The transform columns are big-endian float words.
A single word repeats for the whole track. Verify local digests over
little-endian XYZ WXYZ in increasing frame order. Check the [source
identities](source.tsv), [resulting files](layers.tsv) and [actual
loads](loads.tsv).

The [comparisons](arms.tsv) include sixteen baseline and sixteen full
results. Each of three narrower controls contributes eight results.
The state, check, view and entry counts here are **unequal rows**.
[First offsets](first.tsv) identify the operation, phase and field.
The hip-only and upper-body trials retain 5,653 and 3,640 unequal
markers respectively. In T672 the single left-arm release change
restores both failing streams while leaving 3,502 marker differences.
All four changes together match all sixteen live streams and all
60,206 markers. No strict pass is claimed for these primary runs.
The results cover only the observed [uses](coverage.tsv).
