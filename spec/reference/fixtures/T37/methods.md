# T37 construction measurements

## Inputs

The [primary and expanded cases](inputs.tsv) use the independent Relay Plain field and save. The first nine cases were fixed before the first comparison. After the forward, rear and positive quarter turn matched, the assessor fixed eight more cases with paired lateral offsets. Each pair varies the builder location while keeping the heading and requested site fixed. The additional cases test a timing effect seen in [T22](../T22/findings.md). They are calibration cases.

The T04 rush inventory at 100 includes XSL0001 and XSB0101. The T06 final4 observations at ticks 5 and 9 allow XSL0001 to build XSB0101 and XSB1101. Use T01 defaults, seed 4165, no mods, and two local human seats with factions 4 and 1, teams 2 and 3. The second player stays at its authored start. Both hold fire. Follow the [T22 procedure](../T22/README.md) with a version 0001 scenario. Replace each relay_plain in the scenario descriptor with relay_probe_ followed by the case identifier. Replace the first Relay Plain title with Probe, a space and the case identifier.

Use the [T30 driver](../T30/driver.lua) and replace the C30 log prefix with T37. The [validator](facts.test.mjs) reconstructs the exact substitutions and checks the resulting identities. Yaw is in degrees. Warp at tick 15. At tick 30, test build eligibility and placement, then issue a single valid order. The passive scene issues none. In the observer only, sample each tick from 30 through the cap. Record the first public world state of each whole unit, and the commander again at target appearance. Headings are radians and orientations use x, y, z, w. No joint, muzzle, projectile transform or trajectory was queried.

## Controls

Use the [pinned](pins.tsv) server at speed 10 and a fresh unfocused reader with army 0 view packets and entries. Run one native process at a time. Use the same recording within each case. Include only beats zero through the declared stop, inclusive. Every live game stopped at the bound. Compare live and reference state plus checks. Pair each clean reader with an observer using the same provider. Require matching state, checks, view packets, ordered entries, registrations and relevant file operations. An extra empty mount must reproduce the reference. A nonzero mismatch verdict must equal the number of differing checks and report no crash.

[Operations](operations.tsv) records the terrain open, save and script mapping, and direct model reads. R means the reference supplied the file, G the isolated generated provider, and a dash means no observed read. The [roles](roles.tsv) isolate the generated XSL0001 level-zero model, walk or both from sim-11. Only the movement trial consumed the walk. The other cases omit both walk variants and receive no credit for them. In [comparisons](comparisons.tsv), the two read markers refer to the commander model and walk.

[Receipts](receipts.tsv) identify the requested match, field, scripts and recording by SHA-256. A fresh recording may differ in bytes. [Passes](paired.tsv) identify native lanes and the observed activity, resource and world samples. Each sequence uses one space between fields and a final line feed per row. A dash denotes an unavailable value. Live passes have state and scheduled checks only. The reader's extra rows past the stop are excluded.

## Comparisons

[Actor intervals](actors.tsv) give inclusive first and last script ticks. The commander uses unit ID 0 and the target uses 1. Each positive order produced at least ten consecutive increasing health and progress samples with positive resource usage. [Economy](economy.tsv) records both resources. [Events](events.tsv) retain unit and projectile creation and removal records in ID families 0 and 1. [Samples](samples.tsv) are whole-unit measurements taken only on the synthetic field.

The first and count columns compare each condition with its own reference. Keys use beat for native state, view and check, tick for resources, tick plus unit ID for activity, and tick plus event and ID for world samples. Different sample times count as two keys even if the values match. [Entry changes](changes.tsv) use beat, lane and ID. The non5 columns exclude IDs starting with 5. [Check values](checks.tsv) give all reference checks and every changed check. [Parity](parity.tsv) compares both versions against the reference over the union of their entry keys. A gain is a newly failing key, a fix restores a prior failure, and different_failed counts failures whose incorrect value changed. A prior of reference counts all differences as newly failing.

Run `node --test facts.test.mjs` from this directory in the spec. The tests verify the tables and reject deliberate data errors. The spec contains no private recording or original provider. These checks cannot rerun a native trial.
