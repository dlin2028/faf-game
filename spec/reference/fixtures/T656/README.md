# T656 · Support commander upgrades, movement and automatic fire

All 25 registered presets and four bare controls moved, selected the
enemy and fired. The two providers agree on the live streams in all 58
primary recordings. The [newly measured operations](activities.tsv)
include 100 previously untested unit and mechanic combinations in
[T641](../T641/operations.tsv). The four bare cases repeat 12 earlier
operations. This is a single approach, terrain profile and target type.

| Measurement | Two primary arms for each of 29 actors |
| --- | ---: |
| States and views per stream | 10,498 |
| Computed checks | 232 |
| Stored reports | 231 |
| Ordered entries | 643,784 |
| Markers | 56,211 |
| Hostile main weapon births observed | 349 |
| Births before the move | 51 |

## What the controls establish

For the [four bases and 25 variants](pilots.tsv), use the full ID.
The [assigned item order](presets.tsv) comes from a read-only review
of pinned FAF 3840 declarations, registration, installation and main
weapon rules. The reviewer matched the package identities to
[runtime inputs](../../runtime-inputs.tsv). Compare the 45 assignments
and 42 surviving slot positions with T306. Presence in the assignment
list precedes actual installation. After arrival at script tick 5, all
current items first appeared at tick 7. The older Back item never
appeared in the [current slot observations](equipment.tsv) for Aeon
Rambo, UEF BubbleShield or Cybran Cloak. This observation cannot rule
out an intermediate installation within a tick.

All 12 presets with increased range fired at the target before the move
at tick 60. The other 13 and all four controls first fired after it.
All units advanced their walk clocks during 64–129, reached X above
339 at 119 and were stationary without the walk controller at 130.
Each had a [shot in motion](shots.tsv). [Projectile births](launches.tsv)
record position, rotation and immediate velocity. The zero velocity at
that instant does not describe the later flight. Forward readings
cannot establish slot roll.

## Playback and the missing report

[The installed reader](installed.tsv) on sim-127 reproduced every
observed marker and live stream. All primary files have unequal extra
output. Neither army recorded a terminal result at this cap. The
[ordinary XSL Engineer file](repeat-report-positions.tsv) has no
writer report for beat 150. Keep it that way. The [fresh pair](repeat-reference.tsv)
matched the earlier [live streams](repeat-comparison.tsv). The new
ordinary writer stored beat 150 after 152 advances. It [advanced](repeat-advances.tsv)
191 times overall, up from 181. The earliest extra state difference
was at 182. The new observed writer still advanced 194 times. Both
repeat files carry all four checks. No replay substitution was made.

## Reproduction

Follow the [fixed procedure](../../../changes/2027-01-01-support-presets.md)
and the [paired runner](../../../../tools/differential/README.md) with
the pinned Syrtis field. Generate `presetPilot` for the initial 16
recordings and `presetRest` for the other 42. The combined family is
`preset`. Preserve the [job schedule](schedule.tsv), [identities](identities.tsv)
and [reference commitments](reference.tsv). The trial column identifies
the inherited match recipe. Use the id column for the actual scenario.
The initial bare Aeon observation used an unavailable animator method
and lacked its end marker. Exclude that attempt. The corrected generator
queries the four clock readings on a present animator. A missing clock
cannot earn walk coverage.

Expand [frames](frames.tsv) in file order. Each row selects the
[body](bodies.tsv), [control](controls.tsv), optional [target](targets.tsv)
and ordered [point](points.tsv) values by one-based key. Bind the
comma-separated points in the path order of mount one in the weapon
inventory. Preserve the literal decimal fields. This reconstructs 5,744
body and control samples and 37,626 point readings. The [test](../../../../tests/differential-presets.test.mjs)
rebuilds all 58 event hashes, checks the coverage and rejects changed
item status, target, velocity and path. Run it without private materials
using `node --test tests/differential-presets.test.mjs`.
